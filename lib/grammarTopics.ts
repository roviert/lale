export const GRAMMAR_TOPIC_IDS = ["verbs", "nouns", "pronouns"] as const;

export type GrammarTopicId = (typeof GRAMMAR_TOPIC_IDS)[number];

export interface GrammarTopicMeta {
  id: GrammarTopicId;
  slug: GrammarTopicId;
  title: string;
  shortTitle: string;
  description: string;
  formsCountLabel: string;
}

export const GRAMMAR_TOPICS: readonly GrammarTopicMeta[] = [
  {
    id: "verbs",
    slug: "verbs",
    title: "Времена и спряжение глаголов",
    shortTitle: "Времена глаголов",
    description:
      "10 глаголов в 4 временах (прошедшее, настоящее, будущее и обычное настоящее) — 6 лиц и 240 турецких форм с озвучкой.",
    formsCountLabel: "240 форм · 3 живых примера · озвучка каждой формы",
  },
  {
    id: "nouns",
    slug: "nouns",
    title: "Падежи и склонение существительных",
    shortTitle: "Падежи существительных",
    description:
      "5 турецких падежей в единственном и множественном числе для 12 существительных — таблицы только с турецкими формами и вопросами.",
    formsCountLabel: "120 форм · вопросы падежей · озвучка",
  },
  {
    id: "pronouns",
    slug: "pronouns",
    title: "Склонение местоимений",
    shortTitle: "Местоимения",
    description:
      "8 турецких местоимений от ben до onlar во всех пяти падежах — 40 форм с озвучкой каждой формы.",
    formsCountLabel: "40 форм · 8 местоимений · озвучка",
  },
];

export const GRAMMAR_TOPIC_BY_ID: ReadonlyMap<GrammarTopicId, GrammarTopicMeta> =
  new Map(GRAMMAR_TOPICS.map((topic) => [topic.id, topic]));

export function isGrammarTopicId(value: unknown): value is GrammarTopicId {
  return (
    typeof value === "string" &&
    (GRAMMAR_TOPIC_IDS as readonly string[]).includes(value)
  );
}

export const GRAMMAR_PROGRESS_VERSION = 1 as const;

export interface GrammarProgress {
  version: typeof GRAMMAR_PROGRESS_VERSION;
  /** topicId → timestamp (ms), когда тема впервые отмечена изученной. */
  completed: Record<string, number>;
}

export function createEmptyGrammarProgress(): GrammarProgress {
  return { version: GRAMMAR_PROGRESS_VERSION, completed: {} };
}

export function sanitizeGrammarProgress(input: unknown): GrammarProgress {
  const clean = createEmptyGrammarProgress();

  if (typeof input !== "object" || input === null || Array.isArray(input)) {
    return clean;
  }

  const candidate = input as { version?: unknown; completed?: unknown };

  if (candidate.version !== GRAMMAR_PROGRESS_VERSION) {
    return clean;
  }

  if (
    typeof candidate.completed !== "object" ||
    candidate.completed === null ||
    Array.isArray(candidate.completed)
  ) {
    return clean;
  }

  for (const [topicId, value] of Object.entries(
    candidate.completed as Record<string, unknown>,
  )) {
    if (
      isGrammarTopicId(topicId) &&
      typeof value === "number" &&
      Number.isFinite(value) &&
      value > 0
    ) {
      clean.completed[topicId] = value;
    }
  }

  return clean;
}
