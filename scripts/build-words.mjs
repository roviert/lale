// Сборка data/turkish-words.json из двух исходников:
//   1) data/turkish-words.source.psv — 500 отобранных вручную слов с примерами (id 1..500);
//   2) data/turkish-words.extra.psv — дополнительный частотный словарь (id 501+).
//
// Использование:
//   node scripts/build-words.mjs
//   node scripts/build-words.mjs --source "C:\path\to\tr-frequency-2026.tsv"
//
// Без --source файл частотного списка скачивается с сайта Shiberu.
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SOURCE_PSV = path.join(ROOT, "data", "turkish-words.source.psv");
const EXTRA_PSV = path.join(ROOT, "data", "turkish-words.extra.psv");
const OUTPUT_JSON = path.join(ROOT, "data", "turkish-words.json");
const OUTPUT_META = path.join(ROOT, "data", "turkish-words.meta.json");
const SOURCE_URL = "https://shiberu.app/data/frequency/tr-frequency-2026.tsv";
const SOURCE_LICENSE = "CC BY-SA 4.0";
const SOURCE_PAGE = "https://www.shiberu.app/turkish-frequency-list";

// Слова из верхушки списка, которые не попадают в учебную базу:
// имена собственные и аббревиатуры, дубли словоформ (da/de, mı/mi/mu),
// а также спорные леммы из разбора исходного корпуса.
const EXCLUDED_LEMMAS = [
  "türkiye",
  "türk",
  "istanbul",
  "allah",
  "avrupa",
  "abd",
  "ankara",
  "dr",
  "ali",
  "cumhuriyet",
  "anadolu",
  "tanrı",
  "islam",
  "da",
  "mı",
  "mu",
  "ora",
  "ara",
  "üremek",
  "araştır",
  "tarihi",
  "merkezi",
  "hala",
  "saye",
  "in",
  "tl",
];

const ALLOWED_CATEGORIES = [
  "глагол",
  "существительное",
  "прилагательное",
  "наречие",
  "местоимение",
  "вопрос",
  "связка",
  "союз",
  "частица",
  "послелог",
  "числительное",
  "междометие",
];

const BASE_FIELDS = ["tr", "ru", "category", "example_tr", "example_ru"];
const BASE_LIMIT = 500;
const MIN_TOTAL = 5000;
const COVERAGE_LEVELS = [50, 100, 300, 500, 1000, 2000, 3000, 5000];

function fail(message) {
  console.error(`✖ ${message}`);
  process.exit(1);
}

function parseArgs(argv) {
  const index = argv.indexOf("--source");
  if (index === -1) {
    return { sourceFile: null };
  }
  const sourceFile = argv[index + 1];
  if (!sourceFile) {
    fail("После --source нужен путь к файлу tr-frequency-2026.tsv");
  }
  return { sourceFile: path.resolve(sourceFile) };
}

async function loadFrequencyRows(sourceFile) {
  let raw;
  if (sourceFile) {
    raw = await readFile(sourceFile, "utf8");
  } else {
    const response = await fetch(SOURCE_URL);
    if (!response.ok) {
      fail(`Не удалось скачать частотный список: HTTP ${response.status}`);
    }
    raw = await response.text();
  }

  const rows = raw
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .slice(1)
    .filter(Boolean)
    .map((line) => {
      const [rank, lemma, perMillion] = line.split("\t");
      return {
        rank: Number(rank),
        lemma: lemma?.trim() ?? "",
        perMillion: Number(perMillion),
      };
    });

  if (rows.length < 1000 || rows.some((row) => !row.lemma || !Number.isFinite(row.perMillion))) {
    fail("Частотный список повреждён или имеет неожиданный формат");
  }

  return rows;
}

/** Первое (самое частотное) вхождение леммы: в списке есть повторы. */
function buildFrequencyIndex(rows) {
  const index = new Map();
  for (const row of rows) {
    const lemma = row.lemma.toLocaleLowerCase("tr");
    if (!index.has(lemma)) {
      index.set(lemma, row);
    }
  }
  return index;
}

function buildExpectedBase(rows) {
  const excluded = new Set(EXCLUDED_LEMMAS);
  const missing = EXCLUDED_LEMMAS.filter(
    (lemma) => !rows.some((row) => row.lemma.toLocaleLowerCase("tr") === lemma),
  );
  if (missing.length > 0) {
    fail(`В исходном списке не найдены исключённые леммы: ${missing.join(", ")}`);
  }

  return rows
    .filter((row) => !excluded.has(row.lemma.toLocaleLowerCase("tr")))
    .slice(0, BASE_LIMIT);
}

function normalizeText(value) {
  return value.normalize("NFC").replace(/[ \t]+/g, " ").trim();
}

function checkCommonFields(errors, label, tr, ru, category) {
  if (!tr || !ru || !category) {
    errors.push(`${label}: есть пустое поле`);
    return;
  }
  if (!/^[a-zçğıöşüâîû]+$/u.test(tr)) {
    errors.push(`${label}: лемма «${tr}» должна быть в нижнем регистре без пробелов и цифр`);
  }
  if (!ALLOWED_CATEGORIES.includes(category)) {
    errors.push(`${label}: неизвестная категория «${category}»`);
  }
  if (!/[А-ЯЁа-яё]/.test(ru)) {
    errors.push(`${label}: русский перевод «${ru}» без кириллицы`);
  }
  if (/[A-Za-z]/.test(ru.replace(/[IVXLC]+/g, ""))) {
    errors.push(`${label}: в русском переводе «${ru}» остались латинские буквы`);
  }
  // В переводах допустимы только русские буквы, пробелы, знаки препинания и цифры.
  if (/[^\p{Script=Cyrillic}\s.,;:!?()«»—–\-\d…]/u.test(ru)) {
    errors.push(`${label}: недопустимые символы в переводе «${ru}»`);
  }
}

async function main() {
  const { sourceFile } = parseArgs(process.argv.slice(2));
  const rows = await loadFrequencyRows(sourceFile);
  const freqIndex = buildFrequencyIndex(rows);
  const expectedBase = buildExpectedBase(rows);
  const baseLastRank = expectedBase[expectedBase.length - 1].rank;

  const sourcePsv = (await readFile(SOURCE_PSV, "utf8")).replace(/^\uFEFF/, "");
  const baseLines = sourcePsv.split(/\r?\n/).filter((line) => line.trim().length > 0);
  const extraPsv = (await readFile(EXTRA_PSV, "utf8")).replace(/^\uFEFF/, "");
  const extraLines = extraPsv.split(/\r?\n/).filter((line) => line.trim().length > 0);

  if (baseLines.length !== BASE_LIMIT) {
    fail(`В ${path.relative(ROOT, SOURCE_PSV)} должно быть ${BASE_LIMIT} строк, сейчас ${baseLines.length}`);
  }

  const errors = [];
  const seenTr = new Set();
  const seenRuBase = new Set();
  const seenExample = new Set();
  const words = [];

  baseLines.forEach((line, index) => {
    const id = index + 1;
    const cells = line.split("|").map(normalizeText);
    const label = `база, строка ${id}`;

    if (cells.length !== BASE_FIELDS.length) {
      errors.push(`${label}: ожидалось 5 полей через «|», получено ${cells.length}`);
      return;
    }

    const [tr, ru, category, exampleTr, exampleRu] = cells;
    const sourceRow = expectedBase[index];

    checkCommonFields(errors, label, tr, ru, category);
    if (!exampleTr || !exampleRu) {
      errors.push(`${label}: пустой пример`);
    }
    if (tr !== sourceRow?.lemma) {
      errors.push(
        `${label}: «${tr}» не совпадает с ожидаемой леммой «${sourceRow?.lemma ?? "—"}» (порядок частотности)`,
      );
    }
    if (seenTr.has(tr)) {
      errors.push(`${label}: дубликат слова «${tr}»`);
    }
    if (seenRuBase.has(ru)) {
      errors.push(`${label}: дубликат перевода «${ru}»`);
    }
    if (seenExample.has(exampleTr)) {
      errors.push(`${label}: дубликат примера «${exampleTr}»`);
    }
    if (exampleTr.length < 6 || exampleTr.length > 90) {
      errors.push(`${label}: пример должен быть коротким (6–90 символов)`);
    }
    if (!/[.!?]$/.test(exampleTr) || !/[.!?]$/.test(exampleRu)) {
      errors.push(`${label}: примеры на турецком и русском должны заканчиваться знаком препинания`);
    }
    if (!/[А-ЯЁа-яё]/.test(exampleRu)) {
      errors.push(`${label}: перевод примера без кириллицы`);
    }

    seenTr.add(tr);
    seenRuBase.add(ru);
    seenExample.add(exampleTr);

    words.push({
      id,
      tr,
      ru,
      category,
      example_tr: exampleTr,
      example_ru: exampleRu,
    });
  });

  const extraRanked = [];
  extraLines.forEach((line, index) => {
    const id = BASE_LIMIT + index + 1;
    const cells = line.split("|").map(normalizeText);
    const label = `дополнение, строка ${index + 1}`;

    if (cells.length !== 3) {
      errors.push(`${label}: ожидалось 3 поля через «|» (tr|ru|category), получено ${cells.length}`);
      return;
    }

    const [tr, ru, category] = cells;
    checkCommonFields(errors, label, tr, ru, category);

    if (seenTr.has(tr)) {
      errors.push(`${label}: дубликат слова «${tr}»`);
    }
    if (EXCLUDED_LEMMAS.includes(tr)) {
      errors.push(`${label}: лемма «${tr}» входит в список исключённых`);
    }
    const freqRow = freqIndex.get(tr);
    if (!freqRow) {
      errors.push(`${label}: леммы «${tr}» нет в частотном списке Shiberu`);
    } else if (freqRow.rank <= baseLastRank) {
      errors.push(`${label}: лемма «${tr}» (ранг ${freqRow.rank}) должна идти после базовых 500 (ранг ${baseLastRank})`);
    } else {
      const prev = extraRanked[extraRanked.length - 1];
      if (prev && freqRow.rank < prev.rank) {
        errors.push(
          `${label}: нарушен порядок частотности — «${tr}» (ранг ${freqRow.rank}) идёт после «${prev.tr}» (ранг ${prev.rank})`,
        );
      }
      extraRanked.push({ id, tr, ru, category, rank: freqRow.rank, perMillion: freqRow.perMillion });
    }

    seenTr.add(tr);
    words.push({ id, tr, ru, category });
  });

  if (errors.length > 0) {
    fail(`Найдены ошибки (${errors.length}):\n  - ${errors.slice(0, 60).join("\n  - ")}`);
  }

  if (words.length < MIN_TOTAL) {
    fail(`В словаре должно быть не меньше ${MIN_TOTAL} слов, сейчас ${words.length}`);
  }
  if (new Set(words.map((word) => word.id)).size !== words.length) {
    fail("Нарушена уникальность id");
  }
  if (new Set(words.map((word) => word.tr)).size !== words.length) {
    fail("Нарушена уникальность турецких слов");
  }

  const perMillionById = new Map();
  for (const word of words) {
    perMillionById.set(word.id, freqIndex.get(word.tr)?.perMillion ?? 0);
  }
  const coveragePercent = (count) => {
    let sum = 0;
    for (const word of words) {
      if (word.id <= count) {
        sum += perMillionById.get(word.id) ?? 0;
      }
    }
    return Number((sum / 10000).toFixed(1));
  };

  const coverage = {};
  for (const level of COVERAGE_LEVELS) {
    coverage[`top${level}`] = coveragePercent(level);
  }
  coverage.all = coveragePercent(words.length);

  const totalPerMillion = words.reduce(
    (sum, word) => sum + (perMillionById.get(word.id) ?? 0),
    0,
  );

  const categoryCounts = words.reduce((acc, word) => {
    acc[word.category] = (acc[word.category] ?? 0) + 1;
    return acc;
  }, {});

  const extraRanks = extraRanked.map((word) => word.rank);
  const meta = {
    source: {
      name: "Shiberu Turkish Word Frequency List 2026",
      url: SOURCE_PAGE,
      file: SOURCE_URL,
      license: SOURCE_LICENSE,
      fileLicense: "https://shiberu.app/data/frequency/LICENSE-CC-BY-SA-4.0.txt",
      description:
        "80 000 лемматизированных турецких слов; корпус собран из веб-страниц, субтитров, YouTube и Википедии.",
    },
    dictionarySources: [
      {
        name: "FreeDict rus-tur",
        url: "https://freedict.org/",
        license: "CC BY-SA 4.0",
        description: "Русско-турецкий и турецко-русский словарь FreeDict; переводы дополнительных слов.",
      },
      {
        name: "Wiktionary (English / Russian)",
        url: "https://www.wiktionary.org/",
        license: "CC BY-SA 4.0",
        description: "Семантически согласованные переводы и толкования из Викисловаря.",
      },
    ],
    wordCount: words.length,
    baseWordCount: BASE_LIMIT,
    extraWordCount: extraRanked.length,
    selection: {
      firstId: 1,
      lastId: words.length,
      baseLastSourceRank: baseLastRank,
      baseLastSourceLemma: expectedBase[expectedBase.length - 1].lemma,
      extraMinSourceRank: extraRanks.length > 0 ? Math.min(...extraRanks) : null,
      extraMaxSourceRank: extraRanks.length > 0 ? Math.max(...extraRanks) : null,
      extraLastLemma: extraRanked.length > 0 ? extraRanked[extraRanked.length - 1].tr : null,
      excludedLemmas: EXCLUDED_LEMMAS,
    },
    coveragePercent: coverage,
    categoryCounts,
    totalPerMillion: Number(totalPerMillion.toFixed(1)),
    translationsAndExamples:
      "Первые 500 слов — отобранная вручную база с переводами, категориями и примерами. Дополнительные слова (id 501+) — частотный словарь с русскими переводами из открытых словарей; примеров для них нет, произношение озвучивается синтезатором речи в браузере. Проверки выполняет scripts/build-words.mjs и юнит-тесты.",
  };

  await writeFile(OUTPUT_JSON, `${JSON.stringify(words, null, 2)}\n`, "utf8");
  await writeFile(OUTPUT_META, `${JSON.stringify(meta, null, 2)}\n`, "utf8");

  console.log(`✔ ${words.length} слов записано в ${path.relative(ROOT, OUTPUT_JSON)} (база ${BASE_LIMIT} + дополнение ${extraRanked.length})`);
  console.log(
    `✔ Покрытие корпуса: топ-50 — ${coverage.top50}%, топ-100 — ${coverage.top100}%, топ-300 — ${coverage.top300}%, топ-500 — ${coverage.top500}%, топ-1000 — ${coverage.top1000}%, топ-3000 — ${coverage.top3000}%, все ${words.length} — ${coverage.all}%`,
  );
  console.log(`✔ Базовые 500 заканчиваются на «${meta.selection.baseLastSourceLemma}» (ранг ${baseLastRank})`);
  console.log(
    `✔ Дополнение: ранги ${meta.selection.extraMinSourceRank}–${meta.selection.extraMaxSourceRank}, последняя лемма — «${meta.selection.extraLastLemma}»`,
  );
  console.log("✔ Категории:", JSON.stringify(categoryCounts));
}

await main();
