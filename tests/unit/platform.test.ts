import { describe, expect, it } from "vitest";

import {
  changePasswordSchema,
  loginSchema,
  registerSchema,
  sanitizeNextPath,
} from "@/lib/auth-shared";
import {
  GRAMMAR_PROGRESS_VERSION,
  sanitizeGrammarProgress,
} from "@/lib/grammarTopics";
import { DAY_MS, applyRating, createInitialState } from "@/lib/srs";
import {
  MONTHLY_PRICE_TIYIN,
  MONTHLY_PRICE_UZS,
  TRIAL_DAYS,
  TRIAL_DURATION_MS,
  computeTrialEndsAt,
  formatRuDate,
  formatUzs,
  getSubscriptionAccess,
} from "@/lib/subscription";
import {
  VOCAB_STATE_VERSION,
  createEmptyVocabProgress,
} from "@/lib/vocab";
import {
  XP_GRAMMAR_TOPIC,
  XP_VOCAB_LEARNED,
  getLevelInfo,
  getRankTitle,
  mergeGrammarProgress,
  mergeTrainerStates,
  mergeVocabProgress,
  xpAtLevelStart,
} from "@/lib/xp";

const NOW = new Date(2026, 5, 15, 12, 0, 0, 0).getTime();

describe("subscription: цены, даты и форматирование", () => {
  it("фиксирует параметры тарифа: 2 месяца бесплатно, затем 79 000 сум в месяц", () => {
    expect(TRIAL_DAYS).toBe(60);
    expect(TRIAL_DURATION_MS).toBe(60 * DAY_MS);
    expect(MONTHLY_PRICE_UZS).toBe(79_000);
    expect(MONTHLY_PRICE_TIYIN).toBe(7_900_000);
    expect(computeTrialEndsAt(NOW)).toBe(NOW + 60 * DAY_MS);
  });

  it("formatUzs ставит разряды пробелами и знак сум", () => {
    expect(formatUzs(79_000)).toBe("79 000 сум");
    expect(formatUzs(1_234_567)).toBe("1 234 567 сум");
    expect(formatUzs(950)).toBe("950 сум");
    expect(formatUzs(0)).toBe("0 сум");
    expect(formatUzs(-79_000)).toBe("-79 000 сум");
  });

  it("formatRuDate возвращает ДД.ММ.ГГГГ с ведущими нулями", () => {
    expect(formatRuDate(new Date(2026, 0, 5, 10, 0, 0).getTime())).toBe("05.01.2026");
    expect(formatRuDate(new Date(2026, 11, 31, 23, 0, 0).getTime())).toBe("31.12.2026");
  });

  it("во время пробного периода возвращает trialing и остаток дней", () => {
    const access = getSubscriptionAccess({
      trialEndsAt: NOW + 10 * DAY_MS,
      paidUntil: null,
      now: NOW,
    });
    expect(access.status).toBe("trialing");
    expect(access.hasAccess).toBe(true);
    expect(access.daysLeft).toBe(10);
    expect(access.endsAt).toBe(NOW + 10 * DAY_MS);
  });

  it("на границе trialEndsAt === now и позже доступ закрыт (expired)", () => {
    for (const trialEndsAt of [NOW, NOW - 1]) {
      const access = getSubscriptionAccess({ trialEndsAt, paidUntil: null, now: NOW });
      expect(access.status).toBe("expired");
      expect(access.hasAccess).toBe(false);
      expect(access.daysLeft).toBe(0);
    }
  });

  it("оплаченная подписка открывает доступ даже после конца trial", () => {
    const paidUntil = NOW + 30 * DAY_MS;
    const access = getSubscriptionAccess({
      trialEndsAt: NOW - 5 * DAY_MS,
      paidUntil,
      now: NOW,
    });
    expect(access.status).toBe("active");
    expect(access.hasAccess).toBe(true);
    expect(access.label).toBe("Подписка активна");
    expect(access.endsAt).toBe(paidUntil);
    expect(access.daysLeft).toBe(30);
  });

  it("ранняя оплата сохраняет оставшиеся дни trial: endsAt — более поздняя дата", () => {
    const paidUntil = NOW + 89 * DAY_MS;
    const access = getSubscriptionAccess({
      trialEndsAt: NOW + 59 * DAY_MS,
      paidUntil,
      now: NOW,
    });
    expect(access.status).toBe("active");
    expect(access.endsAt).toBe(paidUntil);

    const longerTrial = getSubscriptionAccess({
      trialEndsAt: NOW + 90 * DAY_MS,
      paidUntil,
      now: NOW,
    });
    expect(longerTrial.endsAt).toBe(NOW + 90 * DAY_MS);
    expect(longerTrial.daysLeft).toBe(90);
  });

  it("истёкшая или некорректная paidUntil не даёт доступ (откат на trial / expired)", () => {
    const onTrial = getSubscriptionAccess({
      trialEndsAt: NOW + 3 * DAY_MS,
      paidUntil: NOW,
      now: NOW,
    });
    expect(onTrial.status).toBe("trialing");
    expect(onTrial.endsAt).toBe(NOW + 3 * DAY_MS);

    const expired = getSubscriptionAccess({
      trialEndsAt: NOW - 3 * DAY_MS,
      paidUntil: NOW - DAY_MS,
      now: NOW,
    });
    expect(expired.status).toBe("expired");

    const nanPaid = getSubscriptionAccess({
      trialEndsAt: NOW - 3 * DAY_MS,
      paidUntil: Number.NaN,
      now: NOW,
    });
    expect(nanPaid.status).toBe("expired");
  });
});

describe("XP и уровни", () => {
  it("xpAtLevelStart считает пороги 0, 100, 300, 600 и защищается от уровней < 1", () => {
    expect(xpAtLevelStart(1)).toBe(0);
    expect(xpAtLevelStart(2)).toBe(100);
    expect(xpAtLevelStart(3)).toBe(300);
    expect(xpAtLevelStart(4)).toBe(600);
    expect(xpAtLevelStart(0)).toBe(0);
    expect(xpAtLevelStart(-5)).toBe(0);
    expect(xpAtLevelStart(2.9)).toBe(100);
  });

  it("getLevelInfo на границах уровней 0, 99, 100, 299, 300 и отрицательном XP", () => {
    expect(getLevelInfo(0)).toMatchObject({
      level: 1,
      title: "Новичок",
      totalXp: 0,
      levelStartXp: 0,
      nextLevelXp: 100,
      xpIntoLevel: 0,
      xpForNextLevel: 100,
      progressFraction: 0,
    });
    expect(getLevelInfo(99)).toMatchObject({ level: 1, xpIntoLevel: 99 });
    expect(getLevelInfo(99).progressFraction).toBeCloseTo(0.99);
    expect(getLevelInfo(100)).toMatchObject({
      level: 2,
      levelStartXp: 100,
      nextLevelXp: 300,
      xpIntoLevel: 0,
      xpForNextLevel: 200,
      progressFraction: 0,
    });
    expect(getLevelInfo(299)).toMatchObject({ level: 2, xpIntoLevel: 199 });
    expect(getLevelInfo(300)).toMatchObject({
      level: 3,
      title: "Любознательный",
      levelStartXp: 300,
      nextLevelXp: 600,
    });
    expect(getLevelInfo(-40)).toMatchObject({ level: 1, totalXp: 0 });
    expect(getLevelInfo(Number.NaN)).toMatchObject({ level: 1, totalXp: 0 });
  });

  it("звания соответствуют уровням", () => {
    expect(getRankTitle(1)).toBe("Новичок");
    expect(getRankTitle(3)).toBe("Любознательный");
    expect(getRankTitle(5)).toBe("Старательный ученик");
    expect(getRankTitle(8)).toBe("Уверенный ученик");
    expect(getRankTitle(12)).toBe("Знаток языка");
    expect(getRankTitle(15)).toBe("Мастер слов");
    expect(getRankTitle(20)).toBe("Гуру турецкого");
  });

  it("значения наград XP заданы явно и согласованы", () => {
    expect(XP_VOCAB_LEARNED).toBe(10);
    expect(XP_GRAMMAR_TOPIC).toBe(25);
  });
});

describe("merge прогресса (клиент + сервер)", () => {
  it("mergeTrainerStates не теряет повторения, выбирает max reviews и max активность за день", () => {
    const base = applyRating(
      applyRating(createInitialState(10), "c1", "know", NOW - 2_000),
      "c1",
      "know",
      NOW - 1_000,
    );
    const incoming = applyRating(createInitialState(20), "c1", "hard", NOW);
    const mergedBoth = mergeTrainerStates(base, incoming);
    expect(mergedBoth.progress["c1"]?.reviews).toBe(2);
    expect(mergedBoth.progress["c1"]?.lastRating).toBe("know");
    expect(mergedBoth.dailyGoal).toBe(20);

    // При равном числе reviews побеждает более свежий lastReviewedAt.
    const tieBase = applyRating(createInitialState(), "c2", "hard", NOW - 5_000);
    const tieIncoming = applyRating(createInitialState(), "c2", "know", NOW);
    expect(mergeTrainerStates(tieBase, tieIncoming).progress["c2"]?.lastRating).toBe("know");
    expect(mergeTrainerStates(tieIncoming, tieBase).progress["c2"]?.lastRating).toBe("know");

    // Активность по дням — максимум reviews/known, а не сумма дублей.
    const actA = {
      ...createInitialState(),
      activity: { "2026-06-14": { reviews: 3, known: 2 } },
    };
    const actB = {
      ...createInitialState(),
      activity: { "2026-06-14": { reviews: 5, known: 4 }, "2026-06-15": { reviews: 1, known: 1 } },
    };
    const mergedAct = mergeTrainerStates(actA, actB);
    expect(mergedAct.activity["2026-06-14"]).toEqual({ reviews: 5, known: 4 });
    expect(mergedAct.activity["2026-06-15"]).toEqual({ reviews: 1, known: 1 });
  });

  it("mergeVocabProgress объединяет отметки без потерь (incoming перекрывает при совпадении)", () => {
    const base = { version: VOCAB_STATE_VERSION, status: { "1": "learned", "2": "repeat" } } as const;
    const incoming = { version: VOCAB_STATE_VERSION, status: { "2": "learned", "3": "repeat" } } as const;
    expect(mergeVocabProgress(base, incoming).status).toEqual({
      "1": "learned",
      "2": "learned",
      "3": "repeat",
    });
    expect(mergeVocabProgress(base, createEmptyVocabProgress()).status).toEqual(base.status);
  });

  it("mergeGrammarProgress объединяет темы и сохраняет самую раннюю дату изучения", () => {
    const base = { version: GRAMMAR_PROGRESS_VERSION, completed: { verbs: 500, nouns: 800 } };
    const incoming = {
      version: GRAMMAR_PROGRESS_VERSION,
      completed: { verbs: 300, pronouns: 900 },
    };
    expect(mergeGrammarProgress(base, incoming).completed).toEqual({
      verbs: 300,
      nouns: 800,
      pronouns: 900,
    });
  });
});

describe("sanitizeGrammarProgress", () => {
  it("отклоняет чужую версию и не-объекты", () => {
    expect(sanitizeGrammarProgress(null).completed).toEqual({});
    expect(sanitizeGrammarProgress("verbs").completed).toEqual({});
    expect(sanitizeGrammarProgress([]).completed).toEqual({});
    expect(sanitizeGrammarProgress({ version: 2, completed: { verbs: 123 } }).completed).toEqual({});
  });

  it("оставляет только известные темы и конечные положительные timestamps", () => {
    const clean = sanitizeGrammarProgress({
      version: GRAMMAR_PROGRESS_VERSION,
      completed: {
        verbs: 1_700_000_000_000,
        nouns: 0,
        pronouns: Number.NaN,
        unknownTopic: 12345,
      },
    });
    expect(clean).toEqual({
      version: GRAMMAR_PROGRESS_VERSION,
      completed: { verbs: 1_700_000_000_000 },
    });
  });
});

describe("схемы auth и защита от open redirect", () => {
  it("registerSchema нормализует email/имя и проверяет сложность пароля", () => {
    const ok = registerSchema.safeParse({
      name: "  Анна  ",
      email: "  Anna.Smith@Example.COM ",
      password: "Parol12345",
    });
    expect(ok.success).toBe(true);
    if (ok.success) {
      expect(ok.data).toEqual({
        name: "Анна",
        email: "anna.smith@example.com",
        password: "Parol12345",
      });
    }

    expect(registerSchema.safeParse({ name: "А", email: "a@b.co", password: "Parol123" }).success).toBe(false);
    expect(registerSchema.safeParse({ name: "Анна", email: "не-почта", password: "Parol123" }).success).toBe(false);
    expect(registerSchema.safeParse({ name: "Анна", email: "a@b.co", password: "12345678" }).success).toBe(false);
    expect(registerSchema.safeParse({ name: "Анна", email: "a@b.co", password: "abcdefgh" }).success).toBe(false);
    expect(registerSchema.safeParse({ name: "Анна", email: "a@b.co", password: "Ab1" }).success).toBe(false);
  });

  it("loginSchema принимает любой непустой пароль до 128 символов", () => {
    expect(loginSchema.safeParse({ email: "A@B.co", password: "x" }).success).toBe(true);
    expect(loginSchema.safeParse({ email: "a@b.co", password: "" }).success).toBe(false);
    expect(loginSchema.safeParse({ email: "a@b.co", password: "x".repeat(129) }).success).toBe(false);
  });

  it("changePasswordSchema требует currentPassword и стойкий newPassword", () => {
    expect(changePasswordSchema.safeParse({ currentPassword: "oldpass1", newPassword: "newpass2" }).success).toBe(true);
    expect(changePasswordSchema.safeParse({ currentPassword: "", newPassword: "newpass2" }).success).toBe(false);
    expect(changePasswordSchema.safeParse({ currentPassword: "oldpass1", newPassword: "short" }).success).toBe(false);
  });

  it("sanitizeNextPath пропускает только локальные пути кабинета", () => {
    expect(sanitizeNextPath("/app/trainer?deck=cafe#top")).toBe("/app/trainer?deck=cafe#top");
    expect(sanitizeNextPath("/app/grammar/verbs")).toBe("/app/grammar/verbs");
    expect(sanitizeNextPath(null)).toBe("/app");
    expect(sanitizeNextPath(undefined, "/app/billing")).toBe("/app/billing");
    expect(sanitizeNextPath("", "/app/billing")).toBe("/app/billing");

    for (const bad of [
      "//evil.com",
      "///evil.com",
      "https://evil.com",
      "http://evil.com/app",
      "javascript:alert(1)",
      "/\\evil.com",
      "/app\\evil",
      "app/trainer",
      "/app/\npath",
    ]) {
      expect(sanitizeNextPath(bad), bad).toBe("/app");
    }
  });
});
