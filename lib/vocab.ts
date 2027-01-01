import rawWords from "@/data/turkish-words.json";

export const VOCAB_STORAGE_KEY = "lale.vocab.v1";
export const VOCAB_STATE_VERSION = 1 as const;
export const VOCAB_PAGE_SIZE = 24;

export const VOCAB_CATEGORIES = [
  "существительное",
  "глагол",
  "прилагательное",
  "наречие",
  "местоимение",
  "союз",
  "послелог",
  "частица",
  "вопрос",
  "числительное",
  "связка",
  "междометие",
] as const;

export type VocabCategory = (typeof VOCAB_CATEGORIES)[number];

export interface VocabCategoryMeta {
  /** Название для фильтра-чипа: «Глаголы». */
  plural: string;
  /** Подпись на карточке слова: «Глагол». */
  singular: string;
  /** Статические классы Tailwind для бейджа категории. */
  tone: string;
}

export const VOCAB_CATEGORY_META: Record<VocabCategory, VocabCategoryMeta> = {
  существительное: {
    plural: "Существительные",
    singular: "Существительное",
    tone: "bg-deck-sky/10 text-deck-sky",
  },
  глагол: {
    plural: "Глаголы",
    singular: "Глагол",
    tone: "bg-accent-soft text-accent",
  },
  прилагательное: {
    plural: "Прилагательные",
    singular: "Прилагательное",
    tone: "bg-deck-plum/10 text-deck-plum",
  },
  наречие: {
    plural: "Наречия",
    singular: "Наречие",
    tone: "bg-deck-teal/10 text-deck-teal",
  },
  местоимение: {
    plural: "Местоимения",
    singular: "Местоимение",
    tone: "bg-deck-amber/10 text-deck-amber",
  },
  союз: {
    plural: "Союзы",
    singular: "Союз",
    tone: "bg-deck-teal/10 text-deck-teal",
  },
  послелог: {
    plural: "Послелоги",
    singular: "Послелог",
    tone: "bg-deck-plum/10 text-deck-plum",
  },
  частица: {
    plural: "Частицы",
    singular: "Частица",
    tone: "bg-accent-soft text-accent",
  },
  вопрос: {
    plural: "Вопросы",
    singular: "Вопрос",
    tone: "bg-deck-coral/10 text-deck-coral",
  },
  числительное: {
    plural: "Числительные",
    singular: "Числительное",
    tone: "bg-deck-sky/10 text-deck-sky",
  },
  связка: {
    plural: "Связки",
    singular: "Связка",
    tone: "bg-good/10 text-good",
  },
  междометие: {
    plural: "Междометия",
    singular: "Междометие",
    tone: "bg-deck-amber/10 text-deck-amber",
  },
};

export interface VocabWord {
  id: number;
  tr: string;
  ru: string;
  category: VocabCategory;
  /** Примеры есть у первых 500 слов ручной базы; у остальных поля отсутствуют. */
  example_tr?: string;
  example_ru?: string;
}

/**
 * 5000 слов частотного словаря Shiberu 2026 (см. data/turkish-words.meta.json):
 * id 1..500 — отобранная вручную база с примерами, id 501+ — дополнительный
 * частотный словарь. Порядок в массиве совпадает с частотным.
 */
export const VOCAB_WORDS: readonly VocabWord[] = rawWords as VocabWord[];

export const VOCAB_TOTAL = VOCAB_WORDS.length;

/** У первых 500 слов есть записанные MP3 слова и примера; остальные озвучиваются синтезом речи. */
export const VOCAB_RECORDED_AUDIO_MAX_ID = 500;

export const VOCAB_WORD_IDS: ReadonlySet<string> = new Set(
  VOCAB_WORDS.map((word) => String(word.id)),
);

export type VocabLevelId =
  | "top50"
  | "top100"
  | "top300"
  | "top1000"
  | "top3000"
  | "all";

export interface VocabLevel {
  id: VocabLevelId;
  label: string;
  limit: number;
  /** Какую долю словоупотреблений корпуса покрывают эти слова (из meta-файла). */
  coveragePercent: number;
}

export const VOCAB_LEVELS: readonly VocabLevel[] = [
  { id: "top50", label: "Топ-50", limit: 50, coveragePercent: 25.9 },
  { id: "top100", label: "Топ-100", limit: 100, coveragePercent: 33.6 },
  { id: "top300", label: "Топ-300", limit: 300, coveragePercent: 49 },
  { id: "top1000", label: "Топ-1000", limit: 1000, coveragePercent: 66.8 },
  { id: "top3000", label: "Топ-3000", limit: 3000, coveragePercent: 79.1 },
  { id: "all", label: `Все ${VOCAB_TOTAL}`, limit: VOCAB_TOTAL, coveragePercent: 82.2 },
];

export const DEFAULT_VOCAB_LEVEL: VocabLevelId = "all";

export function getVocabLevel(id: VocabLevelId): VocabLevel {
  return VOCAB_LEVELS.find((level) => level.id === id) ?? VOCAB_LEVELS[VOCAB_LEVELS.length - 1]!;
}

export type VocabStatus = "learned" | "repeat";
export type VocabStatusFilter = "all" | "new" | VocabStatus;

export interface VocabStatusFilterOption {
  id: VocabStatusFilter;
  label: string;
}

export const VOCAB_STATUS_FILTERS: readonly VocabStatusFilterOption[] = [
  { id: "all", label: "Все" },
  { id: "new", label: "Не отмечено" },
  { id: "learned", label: "Выучено" },
  { id: "repeat", label: "Повторить" },
];

export interface VocabProgress {
  version: typeof VOCAB_STATE_VERSION;
  /** Ключ — id слова в виде строки, значение — отметка пользователя. */
  status: Record<string, VocabStatus>;
}

export interface VocabCounts {
  total: number;
  learned: number;
  repeat: number;
  fresh: number;
}

export interface VocabFilterOptions {
  level: VocabLevelId;
  category: VocabCategory | "all";
  status: VocabStatusFilter;
  query: string;
  progress: VocabProgress;
}

export function createEmptyVocabProgress(): VocabProgress {
  return { version: VOCAB_STATE_VERSION, status: {} };
}

export function isVocabStatus(value: unknown): value is VocabStatus {
  return value === "learned" || value === "repeat";
}

export function isVocabCategory(value: unknown): value is VocabCategory {
  return (
    typeof value === "string" &&
    (VOCAB_CATEGORIES as readonly string[]).includes(value)
  );
}

/**
 * Мягкая проверка сохранённых отметок: неизвестные id, чужие значения и
 * лишние ключи отбрасываются; несовместимая версия или мусор вместо объекта
 * дают null — тогда словарь стартует с чистого листа.
 */
export function sanitizeVocabProgress(
  input: unknown,
  validIds: ReadonlySet<string> = VOCAB_WORD_IDS,
): VocabProgress | null {
  if (typeof input !== "object" || input === null || Array.isArray(input)) {
    return null;
  }

  const candidate = input as { version?: unknown; status?: unknown };

  if (candidate.version !== VOCAB_STATE_VERSION) {
    return null;
  }

  const rawStatus = candidate.status;

  if (rawStatus === undefined) {
    return createEmptyVocabProgress();
  }

  if (typeof rawStatus !== "object" || rawStatus === null || Array.isArray(rawStatus)) {
    return null;
  }

  const status: Record<string, VocabStatus> = {};

  for (const [id, value] of Object.entries(rawStatus as Record<string, unknown>)) {
    if (validIds.has(id) && isVocabStatus(value)) {
      status[id] = value;
    }
  }

  return { version: VOCAB_STATE_VERSION, status };
}

export function setVocabStatus(
  progress: VocabProgress,
  id: number | string,
  next: VocabStatus | null,
): VocabProgress {
  const key = String(id);
  const status = { ...progress.status };

  if (next === null) {
    delete status[key];
  } else {
    status[key] = next;
  }

  return { ...progress, status };
}

/** Повторный клик по той же отметке снимает её, клик по другой — меняет статус. */
export function toggleVocabStatus(
  progress: VocabProgress,
  id: number | string,
  target: VocabStatus,
): VocabProgress {
  const key = String(id);
  const current = progress.status[key];

  return setVocabStatus(progress, key, current === target ? null : target);
}

export function getVocabStatus(
  progress: VocabProgress,
  id: number | string,
): VocabStatus | null {
  return progress.status[String(id)] ?? null;
}

export function countVocabStatuses(
  words: readonly VocabWord[],
  progress: VocabProgress,
): VocabCounts {
  let learned = 0;
  let repeat = 0;

  for (const word of words) {
    const status = progress.status[String(word.id)];

    if (status === "learned") {
      learned += 1;
    } else if (status === "repeat") {
      repeat += 1;
    }
  }

  return {
    total: words.length,
    learned,
    repeat,
    fresh: words.length - learned - repeat,
  };
}

/**
 * Приводит слово или запрос к виду для поиска: нижний регистр (с турецкими
 * правилами İ/i и I/ı), латиница без диакритики (ç→c, ğ→g, ı→i, ö→o, ş→s,
 * ü→u), «ё» и «й» — к «е» и «и», лишние пробелы убираются.
 */
export function foldSearch(value: string): string {
  return value
    .toLocaleLowerCase("tr")
    .replace(/ı/g, "i")
    .normalize("NFD")
    .replace(/\p{M}+/gu, "")
    .replace(/ё/g, "е")
    .trim()
    .replace(/\s+/g, " ");
}

function queryTokens(query: string): string[] {
  const folded = foldSearch(query);
  return folded.length > 0 ? folded.split(" ") : [];
}

/** Диакритико-независимый поиск по турецкому слову и русскому переводу. */
export function matchesVocabQuery(word: VocabWord, query: string): boolean {
  const tokens = queryTokens(query);

  if (tokens.length === 0) {
    return true;
  }

  const haystack = `${foldSearch(word.tr)} ${foldSearch(word.ru)}`;
  return tokens.every((token) => haystack.includes(token));
}

export function filterVocab(
  words: readonly VocabWord[],
  options: VocabFilterOptions,
): VocabWord[] {
  const limit = getVocabLevel(options.level).limit;
  const tokens = queryTokens(options.query);

  return words.filter((word) => {
    if (word.id > limit) {
      return false;
    }

    if (options.category !== "all" && word.category !== options.category) {
      return false;
    }

    const status = options.progress.status[String(word.id)] ?? null;

    if (options.status === "new" && status !== null) {
      return false;
    }

    if (
      (options.status === "learned" || options.status === "repeat") &&
      status !== options.status
    ) {
      return false;
    }

    if (tokens.length > 0) {
      const haystack = `${foldSearch(word.tr)} ${foldSearch(word.ru)}`;
      return tokens.every((token) => haystack.includes(token));
    }

    return true;
  });
}

/** «0,2%», «49,5%», «100%» — процент выученных слов с запятой, как принято в русском. */
export function formatVocabPercent(learned: number, total: number): string {
  if (total <= 0) {
    return "0%";
  }

  const clamped = Math.min(total, Math.max(0, learned));
  const percent = Math.round((clamped / total) * 1000) / 10;

  return `${String(percent).replace(".", ",")}%`;
}

/** Число с запятой для подписи покрытия корпуса: 25.9 → «25,9». */
export function formatCoveragePercent(value: number): string {
  return String(value).replace(".", ",");
}
