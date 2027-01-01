import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import meta from "@/data/turkish-words.meta.json";
import {
  DEFAULT_VOCAB_LEVEL,
  VOCAB_CATEGORIES,
  VOCAB_CATEGORY_META,
  VOCAB_LEVELS,
  VOCAB_PAGE_SIZE,
  VOCAB_STATE_VERSION,
  VOCAB_STATUS_FILTERS,
  VOCAB_STORAGE_KEY,
  VOCAB_TOTAL,
  VOCAB_WORDS,
  VOCAB_WORD_IDS,
  countVocabStatuses,
  createEmptyVocabProgress,
  filterVocab,
  foldSearch,
  formatCoveragePercent,
  formatVocabPercent,
  getVocabLevel,
  getVocabStatus,
  isVocabCategory,
  isVocabStatus,
  matchesVocabQuery,
  sanitizeVocabProgress,
  setVocabStatus,
  toggleVocabStatus,
} from "@/lib/vocab";

const WORD_JSON_PATH = new URL("../../data/turkish-words.json", import.meta.url);
const ALL_ON = {
  level: "all" as const,
  category: "all" as const,
  status: "all" as const,
  query: "",
  progress: createEmptyVocabProgress(),
};

describe("data/turkish-words.json", () => {
  it("содержит 5000 слов с id 1..5000 по порядку частотности", () => {
    expect(VOCAB_WORDS).toHaveLength(5000);
    expect(VOCAB_TOTAL).toBe(5000);
    expect(VOCAB_WORDS.map((word) => word.id)).toEqual(
      Array.from({ length: 5000 }, (_, index) => index + 1),
    );
    expect(VOCAB_WORD_IDS.size).toBe(5000);
    expect(VOCAB_WORDS[0]).toMatchObject({ id: 1, tr: "ve", category: "союз" });
    expect(VOCAB_WORDS[499]).toMatchObject({
      id: 500,
      tr: "yayın",
      category: "существительное",
    });
    expect(VOCAB_WORDS[500]).toMatchObject({
      id: 501,
      tr: "içermek",
      category: "глагол",
    });
    expect(VOCAB_WORDS[4999]).toMatchObject({
      id: 5000,
      tr: "gözyaşı",
      category: "существительное",
    });
  });

  it("не имеет пустых полей, дубликатов слов и неизвестных категорий", () => {
    const seenTr = new Set<string>();
    const seenBaseRu = new Set<string>();
    let baseCount = 0;
    let extraCount = 0;

    for (const word of VOCAB_WORDS) {
      const isBase = word.id <= 500;

      if (isBase) {
        baseCount += 1;
      } else {
        extraCount += 1;
      }

      expect(Object.keys(word).sort()).toEqual(
        isBase
          ? ["category", "example_ru", "example_tr", "id", "ru", "tr"]
          : ["category", "id", "ru", "tr"],
      );
      expect(word.tr.trim()).toBe(word.tr);
      expect(word.tr.length).toBeGreaterThan(0);
      expect(word.ru.trim().length).toBeGreaterThan(0);
      expect(word.tr).toBe(word.tr.toLocaleLowerCase("tr"));
      expect(word.tr).toMatch(/^[a-zçğıöşüâîû]+$/u);
      expect(isVocabCategory(word.category)).toBe(true);

      if (isBase) {
        expect(word.example_tr?.trim().length).toBeGreaterThan(0);
        expect(word.example_ru?.trim().length).toBeGreaterThan(0);
        expect(word.example_tr).toMatch(/[.!?]$/u);
        expect(word.example_ru).toMatch(/[.!?]$/u);
        expect(word.example_ru).toMatch(/[А-ЯЁа-яё]/u);
        expect(seenBaseRu.has(word.ru), `дубликат ru в базе: ${word.ru}`).toBe(false);
        seenBaseRu.add(word.ru);
      } else {
        expect(word.example_tr).toBeUndefined();
        expect(word.example_ru).toBeUndefined();
      }

      expect(seenTr.has(word.tr), `дубликат tr: ${word.tr}`).toBe(false);
      seenTr.add(word.tr);
    }

    expect(baseCount).toBe(500);
    expect(extraCount).toBe(4500);
    expect(seenTr.size).toBe(5000);
    expect(seenBaseRu.size).toBe(500);
  });

  it("корректно хранит турецкие буквы ğ, ş, ç, ı, ö, ü в UTF-8 и NFC", () => {
    const raw = readFileSync(WORD_JSON_PATH, "utf8");

    expect(raw.charCodeAt(0)).not.toBe(0xfeff);
    expect(raw).not.toContain("\uFFFD");
    expect(raw).toContain('"tr": "çok"');
    expect(raw).toContain('"tr": "için"');
    expect(raw).toContain('"tr": "öğrenmek"');
    expect(raw).toContain('"tr": "üç"');
    expect(raw).toContain('"tr": "yıl"');
    expect(raw).toContain('"tr": "başlamak"');
    expect(raw).toContain("Мы пьём чай и кофе.");

    for (const letter of ["ğ", "ş", "ç", "ı", "ö", "ü"]) {
      expect(
        VOCAB_WORDS.some((word) => word.tr.includes(letter)),
        `нет слов с буквой ${letter}`,
      ).toBe(true);
    }

    for (const word of VOCAB_WORDS) {
      for (const value of [
        word.tr,
        word.ru,
        word.category,
        word.example_tr,
        word.example_ru,
      ]) {
        if (value !== undefined) {
          expect(value).toBe(value.normalize("NFC"));
        }
      }
    }
  });

  it("все 12 категорий описаны в VOCAB_CATEGORY_META и встречаются в данных", () => {
    expect(VOCAB_CATEGORIES).toHaveLength(12);
    expect(Object.keys(VOCAB_CATEGORY_META).sort()).toEqual(
      [...VOCAB_CATEGORIES].sort(),
    );

    for (const category of VOCAB_CATEGORIES) {
      const count = VOCAB_WORDS.filter((word) => word.category === category).length;
      expect(count, `категория ${category}`).toBeGreaterThan(0);
      expect(VOCAB_CATEGORY_META[category].plural.length).toBeGreaterThan(0);
      expect(VOCAB_CATEGORY_META[category].singular.length).toBeGreaterThan(0);
      expect(VOCAB_CATEGORY_META[category].tone.length).toBeGreaterThan(0);
    }
  });
});

describe("источник и уровни частотности", () => {
  it("метаданные подтверждают источники и лицензии CC BY-SA 4.0", () => {
    expect(meta.source.name).toContain("Shiberu");
    expect(meta.source.url).toBe("https://www.shiberu.app/turkish-frequency-list");
    expect(meta.source.file).toBe(
      "https://shiberu.app/data/frequency/tr-frequency-2026.tsv",
    );
    expect(meta.source.license).toBe("CC BY-SA 4.0");
    expect(meta.wordCount).toBe(5000);
    expect(meta.baseWordCount).toBe(500);
    expect(meta.extraWordCount).toBe(4500);
    expect(meta.selection.firstId).toBe(1);
    expect(meta.selection.lastId).toBe(5000);
    expect(meta.selection.baseLastSourceLemma).toBe("yayın");
    expect(meta.selection.extraLastLemma).toBe("gözyaşı");
    expect(meta.dictionarySources).toHaveLength(2);
    for (const source of meta.dictionarySources) {
      expect(source.license).toBe("CC BY-SA 4.0");
    }
  });

  it("уровни покрывают частотные срезы и совпадают с покрытием корпуса из meta", () => {
    expect(VOCAB_LEVELS.map((level) => level.limit)).toEqual([
      50, 100, 300, 1000, 3000, 5000,
    ]);

    expect(
      Object.fromEntries(
        VOCAB_LEVELS.map((level) => [level.id, level.coveragePercent]),
      ),
    ).toEqual({
      top50: meta.coveragePercent.top50,
      top100: meta.coveragePercent.top100,
      top300: meta.coveragePercent.top300,
      top1000: meta.coveragePercent.top1000,
      top3000: meta.coveragePercent.top3000,
      all: meta.coveragePercent.all,
    });

    expect(meta.coveragePercent.top5000).toBe(meta.coveragePercent.all);
    expect(formatCoveragePercent(VOCAB_LEVELS[0]!.coveragePercent)).toBe("25,9");
    expect(formatCoveragePercent(VOCAB_LEVELS[2]!.coveragePercent)).toBe("49");

    expect(DEFAULT_VOCAB_LEVEL).toBe("all");
    expect(getVocabLevel("top50").limit).toBe(50);
    expect(getVocabLevel("top1000").limit).toBe(1000);
    expect(getVocabLevel("top3000").limit).toBe(3000);
    expect(getVocabLevel("all").limit).toBe(VOCAB_TOTAL);
    expect(VOCAB_PAGE_SIZE).toBe(24);
  });
});

describe("foldSearch и поиск по словарю", () => {
  it("убирает турецкую и русскую диакритику и нормализует регистр", () => {
    expect(foldSearch("ÇOK")).toBe("cok");
    expect(foldSearch("İçin")).toBe("icin");
    expect(foldSearch("öğrenmek")).toBe("ogrenmek");
    expect(foldSearch("Başlamak")).toBe("baslamak");
    expect(foldSearch("yıl")).toBe("yil");
    expect(foldSearch("üç")).toBe("uc");
    expect(foldSearch("ещё")).toBe("еще");
    expect(foldSearch("  Merhaba   Dünya ")).toBe("merhaba dunya");
    expect(foldSearch("")).toBe("");
  });

  it("«cok» и «çok» находят слова с «çok» без зависимости от диакритики", () => {
    const plain = filterVocab(VOCAB_WORDS, { ...ALL_ON, query: "cok" });
    const accented = filterVocab(VOCAB_WORDS, { ...ALL_ON, query: "çok" });
    const upper = filterVocab(VOCAB_WORDS, { ...ALL_ON, query: "ÇOK" });
    const expected = ["çok", "birçok", "çökmek", "çokça", "çokluk"];

    expect(plain.map((word) => word.tr)).toEqual(expected);
    expect(accented.map((word) => word.tr)).toEqual(expected);
    expect(upper.map((word) => word.tr)).toEqual(expected);
  });

  it("находит слова по русскому переводу и не зависит от «ё»", () => {
    expect(
      filterVocab(VOCAB_WORDS, { ...ALL_ON, query: "вода" }).map((w) => w.tr),
    ).toEqual(["su", "ab"]);

    const withYo = filterVocab(VOCAB_WORDS, { ...ALL_ON, query: "ещё" });
    const withoutYo = filterVocab(VOCAB_WORDS, { ...ALL_ON, query: "еще" });

    expect(withYo.length).toBeGreaterThan(0);
    expect(withoutYo.map((word) => word.id)).toEqual(withYo.map((word) => word.id));
    expect(withYo.map((word) => word.tr)).toContain("daha");
  });

  it("поддерживает несколько слов в запросе и пустой запрос", () => {
    const mixed = filterVocab(VOCAB_WORDS, { ...ALL_ON, query: "yıl год" });
    expect(mixed.map((word) => word.tr)).toEqual([
      "yıl",
      "yıllık",
      "yıllarca",
      "yılbaşı",
    ]);

    const russian = filterVocab(VOCAB_WORDS, { ...ALL_ON, query: "очень много" });
    expect(russian.map((word) => word.tr)).toContain("çok");

    for (const word of [...mixed, ...russian]) {
      expect(matchesVocabQuery(word, word.tr)).toBe(true);
    }
    expect(matchesVocabQuery(VOCAB_WORDS[0]!, "совсем другое")).toBe(false);

    expect(filterVocab(VOCAB_WORDS, { ...ALL_ON, query: "   " })).toHaveLength(5000);
    expect(filterVocab(VOCAB_WORDS, { ...ALL_ON, query: "zzzz-нет-слова" })).toEqual([]);
  });
});

describe("filterVocab: уровни, категории и статусы", () => {
  it("ограничивает выдачу уровнем частотности", () => {
    expect(filterVocab(VOCAB_WORDS, { ...ALL_ON, level: "top50" })).toHaveLength(50);
    expect(filterVocab(VOCAB_WORDS, { ...ALL_ON, level: "top100" })).toHaveLength(100);
    expect(filterVocab(VOCAB_WORDS, { ...ALL_ON, level: "top300" })).toHaveLength(300);
    expect(filterVocab(VOCAB_WORDS, { ...ALL_ON, level: "top1000" })).toHaveLength(1000);
    expect(filterVocab(VOCAB_WORDS, { ...ALL_ON, level: "top3000" })).toHaveLength(3000);
    expect(filterVocab(VOCAB_WORDS, { ...ALL_ON, level: "all" })).toHaveLength(5000);
  });

  it("фильтрует по категории", () => {
    const verbs = filterVocab(VOCAB_WORDS, { ...ALL_ON, category: "глагол" });

    expect(verbs).toHaveLength(641);
    expect(verbs.every((word) => word.category === "глагол")).toBe(true);
    expect(verbs[0]?.tr).toBe("olmak");

    const nouns = filterVocab(VOCAB_WORDS, {
      ...ALL_ON,
      category: "существительное",
    });
    expect(nouns).toHaveLength(3476);
  });

  it("комбинирует уровень, категорию и запрос", () => {
    const result = filterVocab(VOCAB_WORDS, {
      ...ALL_ON,
      level: "top50",
      category: "глагол",
      query: "yap",
    });

    expect(result.map((word) => word.tr)).toEqual(["yapmak"]);
    expect(
      filterVocab(VOCAB_WORDS, {
        ...ALL_ON,
        level: "all",
        category: "существительное",
        query: "yap",
      }).map((word) => word.tr),
    ).toEqual([
      "yapı",
      "yapım",
      "yaprak",
      "altyapı",
      "yapıt",
      "yaptırım",
      "yapıcı",
      "yapışkan",
    ]);
  });

  it("фильтрует по статусам «Выучено», «Повторить» и «Не отмечено»", () => {
    const progress = setVocabStatus(
      setVocabStatus(createEmptyVocabProgress(), 1, "learned"),
      2,
      "repeat",
    );

    expect(
      filterVocab(VOCAB_WORDS, { ...ALL_ON, progress, status: "learned" }).map(
        (word) => word.tr,
      ),
    ).toEqual(["ve"]);
    expect(
      filterVocab(VOCAB_WORDS, { ...ALL_ON, progress, status: "repeat" }).map(
        (word) => word.tr,
      ),
    ).toEqual(["olmak"]);

    const fresh = filterVocab(VOCAB_WORDS, {
      ...ALL_ON,
      progress,
      status: "new",
    });
    expect(fresh).toHaveLength(4998);
    expect(fresh.some((word) => word.id === 1 || word.id === 2)).toBe(false);

    expect(
      filterVocab(VOCAB_WORDS, { ...ALL_ON, progress, status: "all" }),
    ).toHaveLength(5000);
  });
});

describe("прогресс словаря и localStorage", () => {
  it("ключ хранилища и описание статусных фильтров стабильны", () => {
    expect(VOCAB_STORAGE_KEY).toBe("lale.vocab.v1");
    expect(VOCAB_STATE_VERSION).toBe(1);
    expect(VOCAB_STATUS_FILTERS.map((item) => item.id)).toEqual([
      "all",
      "new",
      "learned",
      "repeat",
    ]);
    expect(VOCAB_STATUS_FILTERS.map((item) => item.label)).toEqual([
      "Все",
      "Не отмечено",
      "Выучено",
      "Повторить",
    ]);
    expect(createEmptyVocabProgress()).toEqual({ version: 1, status: {} });
  });

  it("setVocabStatus не мутирует исходный объект и умеет удалять отметку", () => {
    const empty = createEmptyVocabProgress();
    const learned = setVocabStatus(empty, 12, "learned");

    expect(empty.status).toEqual({});
    expect(learned.status).toEqual({ "12": "learned" });
    expect(getVocabStatus(learned, 12)).toBe("learned");
    expect(getVocabStatus(learned, "12")).toBe("learned");
    expect(getVocabStatus(learned, 6)).toBeNull();

    const switched = setVocabStatus(learned, "12", "repeat");
    expect(switched.status).toEqual({ "12": "repeat" });
    expect(learned.status).toEqual({ "12": "learned" });

    const cleared = setVocabStatus(switched, 12, null);
    expect(cleared.status).toEqual({});
    expect(switched.status).toEqual({ "12": "repeat" });
  });

  it("toggleVocabStatus ставит, переключает и снимает отметку", () => {
    let progress = createEmptyVocabProgress();

    progress = toggleVocabStatus(progress, 12, "learned");
    expect(progress.status).toEqual({ "12": "learned" });

    progress = toggleVocabStatus(progress, 12, "repeat");
    expect(progress.status).toEqual({ "12": "repeat" });

    progress = toggleVocabStatus(progress, 12, "repeat");
    expect(progress.status).toEqual({});

    progress = toggleVocabStatus(progress, 12, "repeat");
    expect(progress.status).toEqual({ "12": "repeat" });
  });

  it("считает выученные, отмеченные на повтор и оставшиеся слова", () => {
    let progress = createEmptyVocabProgress();
    progress = setVocabStatus(progress, 12, "learned");
    progress = setVocabStatus(progress, 1, "learned");
    progress = setVocabStatus(progress, 6, "repeat");

    expect(countVocabStatuses(VOCAB_WORDS, progress)).toEqual({
      total: 5000,
      learned: 2,
      repeat: 1,
      fresh: 4997,
    });
    expect(
      countVocabStatuses(VOCAB_WORDS, createEmptyVocabProgress()),
    ).toEqual({ total: 5000, learned: 0, repeat: 0, fresh: 5000 });
  });

  it("sanitizeVocabProgress сохраняет корректные отметки", () => {
    const valid = {
      version: 1,
      status: { "1": "learned", "2": "repeat" },
    };

    expect(sanitizeVocabProgress(valid)).toEqual(valid);
    expect(sanitizeVocabProgress(valid, new Set(["1"]))).toEqual({
      version: 1,
      status: { "1": "learned" },
    });
  });

  it("sanitizeVocabProgress отбрасывает мусор, чужие id и неизвестные статусы", () => {
    const dirty = JSON.parse(
      '{"version":1,"status":{"__proto__":"learned","12":"learned","9999":"repeat","6":"maybe","7":"repeat","8":null,"constructor":"learned"}}',
    ) as unknown;
    const sanitized = sanitizeVocabProgress(dirty);

    expect(sanitized).toEqual({
      version: 1,
      status: { "12": "learned", "7": "repeat" },
    });
    expect(Object.getPrototypeOf(sanitized?.status)).toBe(Object.prototype);
    expect(Object.prototype.hasOwnProperty.call(sanitized?.status ?? {}, "__proto__")).toBe(false);
  });

  it("sanitizeVocabProgress возвращает null на несовместимую версию и неверные корни", () => {
    expect(sanitizeVocabProgress({ version: 2, status: {} })).toBeNull();
    expect(sanitizeVocabProgress({ status: {} })).toBeNull();
    expect(sanitizeVocabProgress({ version: 1, status: [] })).toBeNull();
    expect(sanitizeVocabProgress({ version: 1, status: "learned" })).toBeNull();
    expect(sanitizeVocabProgress("oops")).toBeNull();
    expect(sanitizeVocabProgress(null)).toBeNull();
    expect(sanitizeVocabProgress([1, 2])).toBeNull();
    expect(sanitizeVocabProgress({ version: 1 })).toEqual({
      version: 1,
      status: {},
    });
  });

  it("formatVocabPercent выводит процент с запятой и без лишних нулей", () => {
    expect(formatVocabPercent(0, 5000)).toBe("0%");
    expect(formatVocabPercent(1, 5000)).toBe("0%");
    expect(formatVocabPercent(10, 5000)).toBe("0,2%");
    expect(formatVocabPercent(100, 5000)).toBe("2%");
    expect(formatVocabPercent(250, 5000)).toBe("5%");
    expect(formatVocabPercent(5000, 5000)).toBe("100%");
    expect(formatVocabPercent(5001, 5000)).toBe("100%");
    expect(formatVocabPercent(-3, 5000)).toBe("0%");
    expect(formatVocabPercent(1, 0)).toBe("0%");
  });

  it("isVocabStatus и isVocabCategory распознают только допустимые значения", () => {
    expect(isVocabStatus("learned")).toBe(true);
    expect(isVocabStatus("repeat")).toBe(true);
    expect(isVocabStatus("new")).toBe(false);
    expect(isVocabStatus(null)).toBe(false);
    expect(isVocabCategory("глагол")).toBe(true);
    expect(isVocabCategory("союз")).toBe(true);
    expect(isVocabCategory("наречие")).toBe(true);
    expect(isVocabCategory("unknown")).toBe(false);
    expect(isVocabCategory(42)).toBe(false);
  });
});
