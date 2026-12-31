"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type SetStateAction,
} from "react";

import { useOptionalAccount } from "@/components/platform/account-context";
import {
  CARDS,
  CARDS_BY_DECK,
  DECKS,
  type Deck,
} from "@/data/cards";
import { pluralizeRu } from "@/lib/format";
import {
  TRAINER_STORAGE_KEY,
  applyRating,
  buildQueue,
  countAvailable,
  countLearned,
  createInitialState,
  getRemainingToday,
  getReviewsToday,
  getStreak,
  getTrainerStats,
  getWeeklyActivity,
  sanitizeTrainerState,
  type DailyGoal,
  type Rating,
  type TrainerState,
} from "@/lib/srs";

export type SessionMode = "scheduled" | "practice";

export type TrainerView = "loading" | "dashboard" | "session" | "summary";

export interface SessionState {
  deckId: string | null;
  mode: SessionMode;
  queue: string[];
  total: number;
  firstRatings: Partial<Record<string, Rating>>;
  startedAt: number;
}

export interface SessionSummary {
  total: number;
  firstKnow: number;
  firstHard: number;
  firstAgain: number;
  durationSec: number;
  deckId: string | null;
  mode: SessionMode;
  nextDueAt: number | null;
}

export interface DeckSummary {
  deck: Deck;
  total: number;
  learned: number;
  available: number;
}

export interface MixedAction {
  mode: SessionMode | "unavailable";
  count: number;
  title: string;
  hint: string;
}

export type WeeklyActivity = ReturnType<typeof getWeeklyActivity>;

export interface DashboardData {
  learned: number;
  streak: number;
  accuracy: number | null;
  reviewsToday: number;
  remainingToday: number;
  goalFraction: number;
  weekly: WeeklyActivity;
  weekTotal: number;
  decks: DeckSummary[];
  mixed: MixedAction;
}

export interface TrainerController {
  view: TrainerView;
  state: TrainerState;
  now: number;
  session: SessionState | null;
  summary: SessionSummary | null;
  revealed: boolean;
  storageError: string | null;
  dashboard: DashboardData;
  reveal: () => void;
  rate: (rating: Rating) => void;
  start: (deckId?: string) => void;
  exitSession: () => void;
  goToDashboard: () => void;
  setDailyGoal: (goal: DailyGoal) => void;
  resetProgress: () => void;
}

function countFirstRatings(
  firstRatings: Partial<Record<string, Rating>>,
): Pick<SessionSummary, "firstKnow" | "firstHard" | "firstAgain"> {
  let firstKnow = 0;
  let firstHard = 0;
  let firstAgain = 0;

  for (const rating of Object.values(firstRatings)) {
    if (rating === "know") {
      firstKnow += 1;
    } else if (rating === "hard") {
      firstHard += 1;
    } else if (rating === "again") {
      firstAgain += 1;
    }
  }

  return { firstKnow, firstHard, firstAgain };
}

export interface UseTrainerOptions {
  /** В личном кабинете прогресс хранится в аккаунте на сервере, а не в localStorage. */
  syncToAccount?: boolean;
  /** Если передан id колоды, подход этой колоды стартует сразу после загрузки. */
  initialDeckId?: string | null;
}

export function useTrainer(options?: UseTrainerOptions): TrainerController {
  const account = useOptionalAccount();
  const accountMode = Boolean(options?.syncToAccount && account);
  const initialDeckId = options?.initialDeckId ?? null;

  const [localState, setLocalState] = useState<TrainerState>(() =>
    createInitialState(),
  );
  const [localHydrated, setLocalHydrated] = useState(false);
  const [now, setNow] = useState(0);
  const [session, setSession] = useState<SessionState | null>(null);
  const [summary, setSummary] = useState<SessionSummary | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [storageError, setStorageError] = useState<string | null>(null);

  const state = accountMode && account ? account.bundle.trainer : localState;
  const hydrated =
    accountMode && account ? account.hydrated : localHydrated;

  const setTrainerState = useCallback(
    (updater: SetStateAction<TrainerState>) => {
      if (accountMode && account) {
        account.updateTrainer(updater);
      } else {
        setLocalState(updater);
      }
    },
    [accountMode, account],
  );

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      const loadedAt = Date.now();

      if (accountMode) {
        setNow(loadedAt);
        return;
      }

      let nextState = createInitialState();

      try {
        const raw = window.localStorage.getItem(TRAINER_STORAGE_KEY);

        if (raw) {
          const parsed: unknown = JSON.parse(raw);
          const sanitized = sanitizeTrainerState(parsed);

          if (sanitized) {
            nextState = sanitized;
          } else {
            setStorageError(
              "Сохранённый прогресс был повреждён — мы начали с чистого листа.",
            );
          }
        }
      } catch {
        setStorageError(
          "Браузер не дал прочитать сохранённый прогресс. Тренажёр работает, но прогресс может не сохраниться.",
        );
      }

      setLocalState(nextState);
      setNow(loadedAt);
      setLocalHydrated(true);
    }, 0);

    return () => clearTimeout(timeoutId);
  }, [accountMode]);

  useEffect(() => {
    if (!hydrated || accountMode) {
      return;
    }

    try {
      window.localStorage.setItem(TRAINER_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Сообщаем об ошибке записи в внешний стор;
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setStorageError(
        "Не удалось сохранить прогресс: браузер запретил доступ к хранилищу. Тренировка работает, но после перезагрузки прогресс может пропасть.",
      );
    }
  }, [state, hydrated, accountMode]);

  useEffect(() => {
    if (!hydrated) {
      return;
    }

    const intervalId = window.setInterval(() => {
      setNow(Date.now());
    }, 30_000);

    return () => window.clearInterval(intervalId);
  }, [hydrated]);

  const reviewsToday = hydrated ? getReviewsToday(state, now) : 0;
  const remainingToday = hydrated ? getRemainingToday(state, now) : 0;

  const dashboard = useMemo<DashboardData>(() => {
    const limit = Math.max(
      1,
      remainingToday > 0 ? remainingToday : state.dailyGoal,
    );
    const scheduledQueue = buildQueue(CARDS, state.progress, { limit, now });
    let mixed: MixedAction;

    if (scheduledQueue.length > 0) {
      const count = scheduledQueue.length;
      mixed = {
        mode: "scheduled",
        count,
        title: `Тренировать ${count} ${pluralizeRu(count, ["слово", "слова", "слов"])}`,
        hint:
          remainingToday === 0
            ? "Цель дня выполнена — можно продолжить"
            : `До цели дня: ${remainingToday} ${pluralizeRu(remainingToday, ["карточка", "карточки", "карточек"])}`,
      };
    } else {
      const practiceQueue = buildQueue(CARDS, state.progress, {
        limit,
        now,
        includeNotDue: true,
      });

      mixed =
        practiceQueue.length > 0
          ? {
              mode: "practice",
              count: practiceQueue.length,
              title: "Повторить вне расписания",
              hint: "Все слова на сегодня уже повторены",
            }
          : {
              mode: "unavailable",
              count: 0,
              title: "Карточек пока нет",
              hint: "Загляните чуть позже",
            };
    }

    const weekly = getWeeklyActivity(state.activity, now);
    const decks: DeckSummary[] = DECKS.map((deck) => {
      const deckCards = CARDS_BY_DECK.get(deck.id) ?? [];

      return {
        deck,
        total: deckCards.length,
        learned: countLearned(state, deckCards),
        available: countAvailable(deckCards, state.progress, { now }),
      };
    });

    return {
      learned: countLearned(state),
      streak: getStreak(state.activity, now),
      accuracy: getTrainerStats(state).accuracy,
      reviewsToday,
      remainingToday,
      goalFraction:
        state.dailyGoal > 0
          ? Math.min(1, reviewsToday / state.dailyGoal)
          : 0,
      weekly,
      weekTotal: weekly.reduce((total, day) => total + day.reviews, 0),
      decks,
      mixed,
    };
  }, [state, now, reviewsToday, remainingToday]);

  const view: TrainerView = !hydrated
    ? "loading"
    : session
      ? "session"
      : summary
        ? "summary"
        : "dashboard";

  const reveal = useCallback(() => {
    setRevealed(true);
  }, []);

  const start = useCallback(
    (deckId?: string) => {
      const startedAt = Date.now();
      const remaining = getRemainingToday(state, startedAt);
      const limit = Math.max(
        1,
        remaining > 0 ? remaining : state.dailyGoal,
      );
      let mode: SessionMode = "scheduled";
      let queue = buildQueue(CARDS, state.progress, {
        deckId,
        limit,
        now: startedAt,
      });

      if (queue.length === 0) {
        queue = buildQueue(CARDS, state.progress, {
          deckId,
          limit,
          now: startedAt,
          includeNotDue: true,
        });
        mode = "practice";
      }

      if (queue.length === 0) {
        return;
      }

      setSession({
        deckId: deckId ?? null,
        mode,
        queue,
        total: queue.length,
        firstRatings: {},
        startedAt,
      });
      setSummary(null);
      setRevealed(false);
      setNow(startedAt);
    },
    [state],
  );

  const rate = useCallback(
    (rating: Rating) => {
      if (!session || !revealed || session.queue.length === 0) {
        return;
      }

      const cardId = session.queue[0];

      if (!cardId) {
        return;
      }

      const ratedAt = Date.now();
      const nextState = applyRating(state, cardId, rating, ratedAt);
      const firstRatings: Partial<Record<string, Rating>> = {
        ...session.firstRatings,
      };

      if (firstRatings[cardId] === undefined) {
        firstRatings[cardId] = rating;
      }

      const remainingQueue = session.queue.slice(1);

      if (rating === "again") {
        // Даём мозгу короткую паузу: слово вернётся через несколько карточек.
        const insertAt = Math.min(3, remainingQueue.length);
        remainingQueue.splice(insertAt, 0, cardId);
      }

      setTrainerState(nextState);
      setNow(ratedAt);
      setRevealed(false);

      if (remainingQueue.length === 0) {
        let nextDueAt: number | null = null;

        for (const id of Object.keys(firstRatings)) {
          const dueAt = nextState.progress[id]?.dueAt;

          if (
            dueAt !== undefined &&
            dueAt > ratedAt &&
            (nextDueAt === null || dueAt < nextDueAt)
          ) {
            nextDueAt = dueAt;
          }
        }

        const firstCounts = countFirstRatings(firstRatings);

        setSummary({
          total: session.total,
          ...firstCounts,
          durationSec: Math.max(
            1,
            Math.round((ratedAt - session.startedAt) / 1_000),
          ),
          deckId: session.deckId,
          mode: session.mode,
          nextDueAt,
        });
        setSession(null);
        return;
      }

      setSession({
        ...session,
        queue: remainingQueue,
        firstRatings,
      });
    },
    [session, revealed, state, setTrainerState],
  );

  const autoStartedRef = useRef(false);
  useEffect(() => {
    if (
      !hydrated ||
      !initialDeckId ||
      autoStartedRef.current ||
      session ||
      summary
    ) {
      return;
    }
    if (!DECKS.some((deck) => deck.id === initialDeckId)) {
      return;
    }
    const timeoutId = setTimeout(() => {
      autoStartedRef.current = true;
      start(initialDeckId);
    }, 0);
    return () => clearTimeout(timeoutId);
  }, [hydrated, initialDeckId, session, summary, start]);

  const exitSession = useCallback(() => {
    setSession(null);
    setSummary(null);
    setRevealed(false);
    setNow(Date.now());
  }, []);

  const goToDashboard = useCallback(() => {
    setSummary(null);
    setSession(null);
    setRevealed(false);
    setNow(Date.now());
  }, []);

  const setDailyGoal = useCallback(
    (goal: DailyGoal) => {
      setTrainerState((previous) => ({ ...previous, dailyGoal: goal }));
      setNow(Date.now());
    },
    [setTrainerState],
  );

  const resetProgress = useCallback(() => {
    setTrainerState((previous) => createInitialState(previous.dailyGoal));
    setSession(null);
    setSummary(null);
    setRevealed(false);
    setNow(Date.now());
  }, [setTrainerState]);

  return {
    view,
    state,
    now,
    session,
    summary,
    revealed,
    storageError,
    dashboard,
    reveal,
    rate,
    start,
    exitSession,
    goToDashboard,
    setDailyGoal,
    resetProgress,
  };
}
