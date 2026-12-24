import { CARD_BY_ID, CARDS, type Card } from "@/data/cards";
import { addDays, dateKey, getRecentDays } from "@/lib/date";

export type Rating = "again" | "hard" | "know";

export const DAILY_GOALS = [10, 20, 30] as const;
export type DailyGoal = (typeof DAILY_GOALS)[number];

export const DEFAULT_DAILY_GOAL: DailyGoal = 10;
export const DEFAULT_EASE = 2.3;
export const MIN_EASE = 1.3;
export const MAX_EASE = 3.0;
export const AGAIN_DELAY_MINUTES = 10;
export const MINUTE_MS = 60_000;
export const DAY_MS = 86_400_000;
export const AGAIN_DELAY_MS = AGAIN_DELAY_MINUTES * MINUTE_MS;

export const TRAINER_STORAGE_KEY = "lale.trainer.v1";
export const TRAINER_STATE_VERSION = 1 as const;

export interface CardProgress {
  repetitions: number;
  intervalDays: number;
  ease: number;
  dueAt: number;
  lapses: number;
  reviews: number;
  knownCount: number;
  lastRating: Rating;
  lastReviewedAt: number;
}

export interface DayActivity {
  reviews: number;
  known: number;
}

export interface TrainerState {
  version: typeof TRAINER_STATE_VERSION;
  dailyGoal: DailyGoal;
  progress: Record<string, CardProgress>;
  activity: Record<string, DayActivity>;
}

export interface IntervalPreview {
  unit: "minutes" | "days";
  value: number;
}

export interface QueueOptions {
  deckId?: string;
  limit: number;
  now: number;
  includeNotDue?: boolean;
}

export interface TrainerStats {
  totalReviews: number;
  totalKnown: number;
  accuracy: number | null;
}

export function createInitialState(
  dailyGoal: DailyGoal = DEFAULT_DAILY_GOAL,
): TrainerState {
  return {
    version: TRAINER_STATE_VERSION,
    dailyGoal,
    progress: {},
    activity: {},
  };
}

export function isDailyGoal(value: unknown): value is DailyGoal {
  return (
    typeof value === "number" &&
    (DAILY_GOALS as readonly number[]).includes(value)
  );
}

function clampEase(ease: number): number {
  return Math.min(MAX_EASE, Math.max(MIN_EASE, Number(ease.toFixed(3))));
}

export function previewInterval(
  previous: CardProgress | undefined,
  rating: Rating,
): IntervalPreview {
  if (rating === "again") {
    return { unit: "minutes", value: AGAIN_DELAY_MINUTES };
  }

  const hadSuccessfulRecall =
    previous !== undefined && previous.repetitions > 0;

  if (!hadSuccessfulRecall) {
    return { unit: "days", value: 1 };
  }

  if (rating === "hard") {
    return {
      unit: "days",
      value: Math.max(1, Math.ceil(previous.intervalDays * 1.2)),
    };
  }

  if (previous.repetitions === 1) {
    return { unit: "days", value: 3 };
  }

  return {
    unit: "days",
    value: Math.max(
      previous.intervalDays + 1,
      Math.round(previous.intervalDays * (previous.ease || DEFAULT_EASE)),
    ),
  };
}

export function rateCard(
  previous: CardProgress | undefined,
  rating: Rating,
  now: number,
): CardProgress {
  const baseEase = previous?.ease ?? DEFAULT_EASE;
  const reviews = (previous?.reviews ?? 0) + 1;
  const lapses = previous?.lapses ?? 0;
  const knownCount = previous?.knownCount ?? 0;

  if (rating === "again") {
    return {
      repetitions: 0,
      intervalDays: 0,
      ease: clampEase(baseEase - 0.2),
      dueAt: now + AGAIN_DELAY_MS,
      lapses: lapses + 1,
      reviews,
      knownCount,
      lastRating: "again",
      lastReviewedAt: now,
    };
  }

  const interval = previewInterval(previous, rating);
  const intervalDays = interval.value;

  if (rating === "hard") {
    return {
      repetitions: (previous?.repetitions ?? 0) + 1,
      intervalDays,
      ease: clampEase(baseEase - 0.15),
      dueAt: addDays(now, intervalDays),
      lapses,
      reviews,
      knownCount,
      lastRating: "hard",
      lastReviewedAt: now,
    };
  }

  return {
    repetitions: (previous?.repetitions ?? 0) + 1,
    intervalDays,
    ease: clampEase(baseEase + 0.1),
    dueAt: addDays(now, intervalDays),
    lapses,
    reviews,
    knownCount: knownCount + 1,
    lastRating: "know",
    lastReviewedAt: now,
  };
}

export function applyRating(
  state: TrainerState,
  cardId: string,
  rating: Rating,
  now: number,
): TrainerState {
  const previous = state.progress[cardId];
  const nextCard = rateCard(previous, rating, now);
  const key = dateKey(now);
  const previousActivity = state.activity[key] ?? { reviews: 0, known: 0 };

  return {
    ...state,
    progress: {
      ...state.progress,
      [cardId]: nextCard,
    },
    activity: {
      ...state.activity,
      [key]: {
        reviews: previousActivity.reviews + 1,
        known: previousActivity.known + (rating === "know" ? 1 : 0),
      },
    },
  };
}

export function getReviewsToday(state: TrainerState, now: number): number {
  return state.activity[dateKey(now)]?.reviews ?? 0;
}

export function getRemainingToday(state: TrainerState, now: number): number {
  return Math.max(0, state.dailyGoal - getReviewsToday(state, now));
}

export function isCardAvailable(
  progress: CardProgress | undefined,
  now: number,
): boolean {
  return progress === undefined || progress.dueAt <= now;
}

export function buildQueue(
  cards: readonly Card[],
  progress: Record<string, CardProgress>,
  options: QueueOptions,
): string[] {
  const { deckId, limit, now, includeNotDue = false } = options;

  if (limit <= 0) {
    return [];
  }

  const scoped = deckId
    ? cards.filter((card) => card.deckId === deckId)
    : cards;

  const due: Card[] = [];
  const fresh: Card[] = [];
  const scheduled: Card[] = [];

  for (const card of scoped) {
    const cardProgress = progress[card.id];

    if (!cardProgress) {
      fresh.push(card);
    } else if (cardProgress.dueAt <= now) {
      due.push(card);
    } else {
      scheduled.push(card);
    }
  }

  due.sort(
    (a, b) =>
      (progress[a.id]?.dueAt ?? 0) - (progress[b.id]?.dueAt ?? 0),
  );

  if (includeNotDue && due.length === 0 && fresh.length === 0) {
    scheduled.sort(
      (a, b) =>
        (progress[a.id]?.dueAt ?? 0) - (progress[b.id]?.dueAt ?? 0),
    );
    return scheduled.slice(0, limit).map((card) => card.id);
  }

  const ordered = [...due, ...fresh];
  return ordered.slice(0, limit).map((card) => card.id);
}

export function countAvailable(
  cards: readonly Card[],
  progress: Record<string, CardProgress>,
  options: Omit<QueueOptions, "limit">,
): number {
  return buildQueue(cards, progress, { ...options, limit: Infinity }).length;
}

export function countLearned(
  state: TrainerState,
  cards: readonly Card[] = CARDS,
): number {
  return cards.reduce((total, card) => {
    const cardProgress = state.progress[card.id];
    return total + (cardProgress && cardProgress.repetitions >= 1 ? 1 : 0);
  }, 0);
}

export function getTrainerStats(state: TrainerState): TrainerStats {
  const entries = Object.values(state.progress);

  if (entries.length === 0) {
    return { totalReviews: 0, totalKnown: 0, accuracy: null };
  }

  const totalReviews = entries.reduce((sum, item) => sum + item.reviews, 0);
  const totalKnown = entries.reduce((sum, item) => sum + item.knownCount, 0);

  return {
    totalReviews,
    totalKnown,
    accuracy:
      totalReviews > 0 ? Math.round((totalKnown / totalReviews) * 100) : null,
  };
}

export function getStreak(
  activity: Record<string, DayActivity>,
  now: number,
): number {
  const cursor = new Date(now);
  cursor.setHours(12, 0, 0, 0);

  if ((activity[dateKey(cursor.getTime())]?.reviews ?? 0) === 0) {
    cursor.setDate(cursor.getDate() - 1);
  }

  let streak = 0;

  while ((activity[dateKey(cursor.getTime())]?.reviews ?? 0) > 0) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  return streak;
}

export function getNextDueAt(
  progress: Record<string, CardProgress>,
  now: number,
  cards: readonly Card[] = CARDS,
): number | null {
  let next: number | null = null;

  for (const card of cards) {
    const dueAt = progress[card.id]?.dueAt;

    if (dueAt !== undefined && dueAt > now && (next === null || dueAt < next)) {
      next = dueAt;
    }
  }

  return next;
}

export function getWeeklyActivity(
  activity: Record<string, DayActivity>,
  now: number,
): Array<{ key: string; label: string; reviews: number; isToday: boolean }> {
  return getRecentDays(7, now).map((day) => ({
    ...day,
    reviews: activity[day.key]?.reviews ?? 0,
  }));
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function isRating(value: unknown): value is Rating {
  return value === "again" || value === "hard" || value === "know";
}

function toNonNegativeInt(value: unknown, fallback = 0): number {
  return isFiniteNumber(value) && value >= 0
    ? Math.floor(value)
    : fallback;
}

/**
 * Проверяет данные из localStorage: повреждённые записи отбрасываются,
 * а не ломают тренажёр.
 */
export function sanitizeTrainerState(input: unknown): TrainerState | null {
  if (!isRecord(input) || input.version !== TRAINER_STATE_VERSION) {
    return null;
  }

  const dailyGoal = isDailyGoal(input.dailyGoal)
    ? input.dailyGoal
    : DEFAULT_DAILY_GOAL;
  const progress: Record<string, CardProgress> = {};
  const activity: Record<string, DayActivity> = {};

  if (isRecord(input.progress)) {
    for (const [cardId, value] of Object.entries(input.progress)) {
      if (!CARD_BY_ID.has(cardId) || !isRecord(value) || !isRating(value.lastRating)) {
        continue;
      }

      if (
        !isFiniteNumber(value.dueAt) ||
        !isFiniteNumber(value.lastReviewedAt) ||
        !isFiniteNumber(value.ease)
      ) {
        continue;
      }

      progress[cardId] = {
        repetitions: toNonNegativeInt(value.repetitions),
        intervalDays: toNonNegativeInt(value.intervalDays),
        ease: Math.min(MAX_EASE, Math.max(MIN_EASE, value.ease)),
        dueAt: value.dueAt,
        lapses: toNonNegativeInt(value.lapses),
        reviews: toNonNegativeInt(value.reviews),
        knownCount: toNonNegativeInt(value.knownCount),
        lastRating: value.lastRating,
        lastReviewedAt: value.lastReviewedAt,
      };
    }
  }

  if (isRecord(input.activity)) {
    for (const [key, value] of Object.entries(input.activity)) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(key) || !isRecord(value)) {
        continue;
      }

      const reviews = toNonNegativeInt(value.reviews);
      const known = Math.min(reviews, toNonNegativeInt(value.known));

      if (reviews > 0) {
        activity[key] = { reviews, known };
      }
    }
  }

  return {
    version: TRAINER_STATE_VERSION,
    dailyGoal,
    progress,
    activity,
  };
}
