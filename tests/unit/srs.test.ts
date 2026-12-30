import { describe, expect, it } from "vitest";

import { CARDS, CARDS_BY_DECK, DECKS } from "@/data/cards";
import { addDays, dateKey } from "@/lib/date";
import {
  AGAIN_DELAY_MS,
  DAY_MS,
  DEFAULT_EASE,
  TRAINER_STATE_VERSION,
  applyRating,
  buildQueue,
  countAvailable,
  countLearned,
  createInitialState,
  getNextDueAt,
  getRemainingToday,
  getReviewsToday,
  getStreak,
  getTrainerStats,
  getWeeklyActivity,
  previewInterval,
  rateCard,
  sanitizeTrainerState,
  type TrainerState,
} from "@/lib/srs";

const NOW = new Date(2026, 11, 24, 12, 0, 0, 0).getTime();

describe("data/cards", () => {
  it("содержит 7 колод по 12 уникальных карточек", () => {
    expect(DECKS).toHaveLength(7);
    expect(CARDS).toHaveLength(84);
    expect(new Set(CARDS.map((card) => card.id)).size).toBe(84);

    for (const deck of DECKS) {
      const deckCards = CARDS_BY_DECK.get(deck.id) ?? [];
      expect(deckCards).toHaveLength(12);
      expect(deckCards.every((card) => card.deckId === deck.id)).toBe(true);
    }
  });

  it("у каждой карточки заполнены слово, перевод и пример, а слова не повторяются", () => {
    for (const card of CARDS) {
      expect(card.turkish.trim().length).toBeGreaterThan(0);
      expect(card.russian.trim().length).toBeGreaterThan(0);
      expect(card.example.trim().length).toBeGreaterThan(0);
      expect(card.exampleRu.trim().length).toBeGreaterThan(0);
    }

    expect(new Set(CARDS.map((card) => card.turkish)).size).toBe(CARDS.length);
  });

  it("новые колоды «Животные» и «Местоимения» содержат базовые слова темы", () => {
    const animals = (CARDS_BY_DECK.get("animals") ?? []).map(
      (card) => card.turkish,
    );
    const pronouns = (CARDS_BY_DECK.get("pronouns") ?? []).map(
      (card) => card.turkish,
    );

    for (const word of ["kedi", "köpek", "kuş", "balık", "kaplumbağa"]) {
      expect(animals).toContain(word);
    }

    for (const word of ["ben", "sen", "o", "biz", "siz", "onlar", "bu", "benim"]) {
      expect(pronouns).toContain(word);
    }
  });
});

describe("previewInterval и rateCard", () => {
  it("новичок: «Знаю» — 1 день, «Трудно» — 1 день, «Ещё раз» — 10 минут", () => {
    expect(previewInterval(undefined, "know")).toEqual({
      unit: "days",
      value: 1,
    });
    expect(previewInterval(undefined, "hard")).toEqual({
      unit: "days",
      value: 1,
    });
    expect(previewInterval(undefined, "again")).toEqual({
      unit: "minutes",
      value: 10,
    });
  });

  it("интервалы растут: 1 → 3 → 8 дней для «Знаю»", () => {
    const first = rateCard(undefined, "know", NOW);
    expect(first.intervalDays).toBe(1);
    expect(first.repetitions).toBe(1);
    expect(first.ease).toBeCloseTo(DEFAULT_EASE + 0.1);
    expect(first.dueAt).toBe(NOW + DAY_MS);

    const second = rateCard(first, "know", NOW);
    expect(second.intervalDays).toBe(3);
    expect(second.repetitions).toBe(2);
    expect(second.knownCount).toBe(2);

    const third = rateCard(second, "know", NOW);
    // 3 дня × ease 2.5 = 7.5 → округляем до 8 дней.
    expect(third.intervalDays).toBe(8);
    expect(third.repetitions).toBe(3);
    expect(third.dueAt).toBe(NOW + 8 * DAY_MS);
  });

  it("«Трудно» увеличивает интервал медленнее и снижает ease", () => {
    const learned = rateCard(rateCard(undefined, "know", NOW), "know", NOW);
    expect(previewInterval(learned, "hard")).toEqual({
      unit: "days",
      value: 4,
    });

    const hard = rateCard(learned, "hard", NOW);
    expect(hard.intervalDays).toBe(4);
    expect(hard.repetitions).toBe(3);
    expect(hard.ease).toBeLessThan(learned.ease);
    expect(hard.knownCount).toBe(learned.knownCount);
  });

  it("«Ещё раз» сбрасывает серию, увеличивает lapses и назначает повтор через 10 минут", () => {
    const learned = rateCard(rateCard(undefined, "know", NOW), "know", NOW);
    const again = rateCard(learned, "again", NOW);

    expect(again.repetitions).toBe(0);
    expect(again.intervalDays).toBe(0);
    expect(again.lapses).toBe(1);
    expect(again.dueAt).toBe(NOW + AGAIN_DELAY_MS);
    expect(again.ease).toBeLessThan(learned.ease);
    expect(again.reviews).toBe(learned.reviews + 1);
  });

  it("ease не выходит за границы 1.3…3.0", () => {
    let progress = rateCard(undefined, "know", NOW);

    for (let index = 0; index < 30; index += 1) {
      progress = rateCard(progress, "again", NOW);
    }
    expect(progress.ease).toBeCloseTo(1.3, 3);

    let high = rateCard(undefined, "know", NOW);
    for (let index = 0; index < 30; index += 1) {
      high = rateCard(high, "know", NOW);
    }
    expect(high.ease).toBeCloseTo(3.0, 3);
  });
});

describe("applyRating и статистика", () => {
  it("обновляет прогресс карточки и активность за локальный день", () => {
    const initial = createInitialState();
    const next = applyRating(initial, CARDS[0]!.id, "know", NOW);
    const key = dateKey(NOW);

    expect(next.progress[CARDS[0]!.id]?.lastRating).toBe("know");
    expect(next.activity[key]).toEqual({ reviews: 1, known: 1 });
    expect(getReviewsToday(next, NOW)).toBe(1);
    expect(getRemainingToday(next, NOW)).toBe(9);

    const afterAgain = applyRating(next, CARDS[1]!.id, "again", NOW);
    expect(afterAgain.activity[key]).toEqual({ reviews: 2, known: 1 });
    expect(getRemainingToday(afterAgain, NOW)).toBe(8);
  });

  it("считает точность, изученные слова и следующее повторение", () => {
    let state = createInitialState();
    expect(getTrainerStats(state).accuracy).toBeNull();
    expect(countLearned(state)).toBe(0);
    expect(getNextDueAt(state.progress, NOW)).toBeNull();

    state = applyRating(state, "greetings-merhaba", "know", NOW);
    state = applyRating(state, "greetings-selam", "hard", NOW);
    state = applyRating(state, "greetings-evet", "again", NOW);

    const stats = getTrainerStats(state);
    expect(stats.totalReviews).toBe(3);
    expect(stats.totalKnown).toBe(1);
    expect(stats.accuracy).toBe(33);
    expect(countLearned(state)).toBe(2);
    expect(getNextDueAt(state.progress, NOW)).toBe(NOW + AGAIN_DELAY_MS);
  });

  it("не даёт остатку цели уйти в минус", () => {
    const state = createInitialState(10);
    const activity = { [dateKey(NOW)]: { reviews: 14, known: 9 } };
    const next: TrainerState = { ...state, activity };

    expect(getRemainingToday(next, NOW)).toBe(0);
  });
});

describe("buildQueue и countAvailable", () => {
  it("набирает новичку 10 новых карточек и уважает лимит", () => {
    const queue = buildQueue(CARDS, {}, { limit: 10, now: NOW });

    expect(queue).toHaveLength(10);
    expect(new Set(queue).size).toBe(10);
    expect(queue[0]).toBe("greetings-merhaba");
  });

  it("фильтрует по колоде", () => {
    const deckCards = CARDS_BY_DECK.get("cafe") ?? [];
    const queue = buildQueue(deckCards, {}, { limit: 30, now: NOW });

    expect(queue).toHaveLength(12);
    expect(queue.every((id) => id.startsWith("cafe-"))).toBe(true);
  });

  it("ставит просроченные карточки раньше новых, сортирует их по давности и не берёт запланированные на будущее", () => {
    const progress = {
      // Оценена вчера — пора повторить ровно сегодня.
      "time-bir": rateCard(undefined, "know", NOW - DAY_MS),
      "time-iki": rateCard(undefined, "know", addDays(NOW, -5)),
      "time-uc": rateCard(undefined, "know", addDays(NOW, -2)),
    };
    const queue = buildQueue(CARDS, progress, { limit: 4, now: NOW });

    expect(queue).toHaveLength(4);
    // Раньше всех всплывают самые давно просроченные, затем «time-bir» (dueAt === now),
    // и только потом идут новые карточки.
    expect(queue.slice(0, 3)).toEqual(["time-iki", "time-uc", "time-bir"]);
    expect(queue[3]).toBe("greetings-merhaba");

    const timeQueue = buildQueue(CARDS, progress, {
      deckId: "time",
      limit: 3,
      now: NOW,
    });
    expect(timeQueue).toEqual(["time-iki", "time-uc", "time-bir"]);

    // Если все карточки колоды запланированы на будущее, обычная очередь пуста,
    // а includeNotDue возвращает ближайшие по расписанию.
    const futureProgress = Object.fromEntries(
      CARDS.filter((card) => card.deckId === "time").map((card, index) => [
        card.id,
        rateCard(undefined, "know", addDays(NOW, index)),
      ]),
    );
    expect(
      buildQueue(CARDS, futureProgress, {
        deckId: "time",
        limit: 3,
        now: NOW,
      }),
    ).toEqual([]);
    expect(
      buildQueue(CARDS, futureProgress, {
        deckId: "time",
        limit: 2,
        now: NOW,
        includeNotDue: true,
      }),
    ).toEqual(["time-bir", "time-iki"]);
  });

  it("после «Ещё раз» карточка недоступна до наступления dueAt", () => {
    const progress = {
      "greetings-merhaba": rateCard(undefined, "again", NOW),
    };
    const availableNow = countAvailable(CARDS, progress, { now: NOW });
    const availableLater = buildQueue(CARDS, progress, {
      limit: 10,
      now: NOW + AGAIN_DELAY_MS + 1,
    });

    expect(availableNow).toBe(CARDS.length - 1);
    expect(availableLater).toContain("greetings-merhaba");
  });

  it("includeNotDue возвращает самые близкие по расписанию карточки", () => {
    const progress = {
      "greetings-merhaba": rateCard(undefined, "know", addDays(NOW, -1)),
      "greetings-selam": rateCard(undefined, "know", addDays(NOW, -3)),
    };
    const queue = buildQueue(
      CARDS.filter((card) => card.deckId === "greetings"),
      progress,
      { limit: 2, now: NOW, includeNotDue: true },
    );

    expect(queue[0]).toBe("greetings-selam");
    expect(queue[1]).toBe("greetings-merhaba");
  });

  it("возвращает пустой список, если все карточки на паузе", () => {
    const progress = Object.fromEntries(
      CARDS.map((card) => [card.id, rateCard(undefined, "know", NOW)]),
    );

    expect(buildQueue(CARDS, progress, { limit: 10, now: NOW })).toEqual([]);
    expect(
      buildQueue(CARDS, progress, {
        limit: 2,
        now: NOW,
        includeNotDue: true,
      }),
    ).toHaveLength(2);
  });
});

describe("серия дней и активность за неделю", () => {
  it("считает серию, если сегодня ещё не занимались, но вчера — да", () => {
    const activity = {
      [dateKey(addDays(NOW, -1))]: { reviews: 5, known: 4 },
      [dateKey(addDays(NOW, -2))]: { reviews: 10, known: 7 },
      [dateKey(addDays(NOW, -4))]: { reviews: 3, known: 2 },
    };

    expect(getStreak(activity, NOW)).toBe(2);
  });

  it("продолжает серию, когда сегодня уже есть повторения", () => {
    const activity = {
      [dateKey(NOW)]: { reviews: 1, known: 1 },
      [dateKey(addDays(NOW, -1))]: { reviews: 5, known: 4 },
      [dateKey(addDays(NOW, -3))]: { reviews: 3, known: 2 },
    };

    expect(getStreak(activity, NOW)).toBe(2);
  });

  it("возвращает 0 без активности и 7 дней подряд — для полной недели", () => {
    expect(getStreak({}, NOW)).toBe(0);

    const activity: TrainerState["activity"] = {};
    for (let offset = 0; offset < 7; offset += 1) {
      activity[dateKey(addDays(NOW, -offset))] = { reviews: 4, known: 3 };
    }
    expect(getStreak(activity, NOW)).toBe(7);
  });

  it("строит 7 дней, заканчивая сегодняшним, с количеством повторений", () => {
    const activity = {
      [dateKey(NOW)]: { reviews: 3, known: 2 },
      [dateKey(addDays(NOW, -6))]: { reviews: 8, known: 5 },
      [dateKey(addDays(NOW, -10))]: { reviews: 20, known: 15 },
    };
    const week = getWeeklyActivity(activity, NOW);

    expect(week).toHaveLength(7);
    expect(week[6]).toMatchObject({ isToday: true, reviews: 3 });
    expect(week[0]?.reviews).toBe(8);
    expect(week.reduce((sum, day) => sum + day.reviews, 0)).toBe(11);
  });
});

describe("sanitizeTrainerState", () => {
  const valid = applyRating(
    createInitialState(20),
    "greetings-merhaba",
    "know",
    NOW,
  );

  it("сохраняет корректное состояние без изменений", () => {
    expect(sanitizeTrainerState(JSON.parse(JSON.stringify(valid)))).toEqual(
      valid,
    );
  });

  it("отбрасывает неизвестную версию и мусор вместо объекта", () => {
    expect(sanitizeTrainerState({ ...valid, version: 2 })).toBeNull();
    expect(sanitizeTrainerState("oops")).toBeNull();
    expect(sanitizeTrainerState(null)).toBeNull();
  });

  it("удаляет неизвестные карточки, битые записи и кривую активность", () => {
    const dirty = {
      version: TRAINER_STATE_VERSION,
      dailyGoal: 15,
      progress: {
        ...valid.progress,
        "unknown-card": valid.progress["greetings-merhaba"],
        "greetings-selam": { ...valid.progress["greetings-merhaba"], lastRating: "maybe" },
        "greetings-evet": { ...valid.progress["greetings-merhaba"], dueAt: "soon" },
      },
      activity: {
        ...valid.activity,
        "not-a-date": { reviews: 5, known: 3 },
        "2026-12-01": { reviews: 2, known: 5 },
      },
    };
    const sanitized = sanitizeTrainerState(dirty);

    expect(sanitized).not.toBeNull();
    expect(sanitized?.dailyGoal).toBe(10);
    expect(Object.keys(sanitized?.progress ?? {})).toEqual([
      "greetings-merhaba",
    ]);
    expect(sanitized?.activity["2026-12-01"]).toEqual({
      reviews: 2,
      known: 2,
    });
    expect(sanitized?.activity["not-a-date"]).toBeUndefined();
  });

  it("не падает на состоянии из старой версии без полей", () => {
    expect(
      sanitizeTrainerState({ version: TRAINER_STATE_VERSION }),
    ).toEqual({
      version: TRAINER_STATE_VERSION,
      dailyGoal: 10,
      progress: {},
      activity: {},
    });
  });
});
