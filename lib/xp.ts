import {
  TRAINER_STATE_VERSION,
  type Rating,
  type TrainerState,
} from "@/lib/srs";
import {
  VOCAB_STATE_VERSION,
  type VocabProgress,
} from "@/lib/vocab";
import type { GrammarProgress } from "@/lib/grammarTopics";

/** Сколько XP даёт одна оценка карточки в тренажёре. */
export const XP_PER_RATING: Record<Rating, number> = {
  again: 2,
  hard: 4,
  know: 6,
};

/** Бонус за первое изучение карточки (повторение >= 1). */
export const XP_NEW_LEARNED_CARD = 15;

/** Бонус за слово из частотного словаря, отмеченное «Выучено» (один раз на слово навсегда). */
export const XP_VOCAB_LEARNED = 10;

/** Бонус за изученную тему грамматики (один раз на тему навсегда). */
export const XP_GRAMMAR_TOPIC = 25;

/** Бонус за выполнение дневной цели тренировки (один раз в день). */
export const XP_DAILY_GOAL_BONUS = 30;

/** Бонус за вход в аккаунт (один раз в день). */
export const XP_DAILY_LOGIN_BONUS = 10;

/** Максимум XP за повторения карточек в сутки — защита от накрутки. */
export const DAILY_REVIEW_XP_CAP = 1_000;

/** Максимальное число бонусов за новые повторения карточки за одну синхронизацию. */
export const MAX_REVIEW_DELTA_PER_SYNC = 60;

export interface LevelInfo {
  level: number;
  title: string;
  totalXp: number;
  levelStartXp: number;
  nextLevelXp: number;
  xpIntoLevel: number;
  xpForNextLevel: number;
  progressFraction: number;
}

interface LevelRank {
  minLevel: number;
  title: string;
}

const LEVEL_RANKS: readonly LevelRank[] = [
  { minLevel: 20, title: "Гуру турецкого" },
  { minLevel: 15, title: "Мастер слов" },
  { minLevel: 12, title: "Знаток языка" },
  { minLevel: 8, title: "Уверенный ученик" },
  { minLevel: 5, title: "Старательный ученик" },
  { minLevel: 3, title: "Любознательный" },
  { minLevel: 1, title: "Новичок" },
];

/** Суммарный XP, с которого начинается уровень level (1 → 0, 2 → 100, 3 → 300…). */
export function xpAtLevelStart(level: number): number {
  const safeLevel = Math.max(1, Math.floor(level));
  return 50 * (safeLevel - 1) * safeLevel;
}

export function getRankTitle(level: number): string {
  for (const rank of LEVEL_RANKS) {
    if (level >= rank.minLevel) {
      return rank.title;
    }
  }
  return "Новичок";
}

export function getLevelInfo(xp: number): LevelInfo {
  const totalXp = Number.isFinite(xp) && xp > 0 ? Math.floor(xp) : 0;
  let level = 1;

  while (xpAtLevelStart(level + 1) <= totalXp) {
    level += 1;
  }

  const levelStartXp = xpAtLevelStart(level);
  const nextLevelXp = xpAtLevelStart(level + 1);
  const xpForNextLevel = nextLevelXp - levelStartXp;
  const xpIntoLevel = totalXp - levelStartXp;

  return {
    level,
    title: getRankTitle(level),
    totalXp,
    levelStartXp,
    nextLevelXp,
    xpIntoLevel,
    xpForNextLevel,
    progressFraction:
      xpForNextLevel > 0 ? Math.min(1, Math.max(0, xpIntoLevel / xpForNextLevel)) : 0,
  };
}

/**
 * Объединяет состояние тренажёра с сервера и клиента без потери повторений:
 * по каждой карточке побеждает запись с большим числом повторений
 * (при равенстве — с более поздним lastReviewedAt), активность по дням — max.
 */
export function mergeTrainerStates(
  base: TrainerState,
  incoming: TrainerState,
): TrainerState {
  const progress: TrainerState["progress"] = { ...base.progress };

  for (const [cardId, nextCard] of Object.entries(incoming.progress)) {
    const prev = progress[cardId];

    if (!prev) {
      progress[cardId] = nextCard;
      continue;
    }

    if (nextCard.reviews !== prev.reviews) {
      progress[cardId] = nextCard.reviews > prev.reviews ? nextCard : prev;
    } else {
      progress[cardId] =
        nextCard.lastReviewedAt >= prev.lastReviewedAt ? nextCard : prev;
    }
  }

  const activity: TrainerState["activity"] = { ...base.activity };

  for (const [day, nextDay] of Object.entries(incoming.activity)) {
    const prevDay = activity[day];

    if (!prevDay || nextDay.reviews > prevDay.reviews) {
      activity[day] = { ...nextDay };
    }
  }

  return {
    version: TRAINER_STATE_VERSION,
    dailyGoal: incoming.dailyGoal,
    progress,
    activity,
  };
}

/** Объединяет отметки словаря: отсутствующие на одной стороне отметки не теряются. */
export function mergeVocabProgress(
  base: VocabProgress,
  incoming: VocabProgress,
): VocabProgress {
  return {
    version: VOCAB_STATE_VERSION,
    status: {
      ...base.status,
      ...incoming.status,
    },
  };
}

/** Объединяет отметки изученных тем грамматики (ранняя дата изучения сохраняется). */
export function mergeGrammarProgress(
  base: GrammarProgress,
  incoming: GrammarProgress,
): GrammarProgress {
  const completed: Record<string, number> = { ...base.completed };

  for (const [topicId, completedAt] of Object.entries(incoming.completed)) {
    const prev = completed[topicId];
    completed[topicId] = prev === undefined ? completedAt : Math.min(prev, completedAt);
  }

  return { version: 1, completed };
}
