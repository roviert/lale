import { randomUUID } from "node:crypto";
import { existsSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";

import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { CARDS } from "@/data/cards";
import { SESSION_DURATION_MS } from "@/lib/auth-shared";
import {
  completePayment,
  createPendingPayment,
  getPaidUntil,
  getPaymentById,
  isPaymentsTestModeEnabled,
  listUserPayments,
} from "@/lib/billing-store";
import {
  computeClickSign,
  deriveClickPrepareId,
  handleClickCallback,
} from "@/lib/click";
import { dateKey } from "@/lib/date";
import { buildPaymeCheckoutUrl, decodePaymeCheckoutParams, handlePaymeRpc } from "@/lib/payme";
import {
  MONTHLY_PRICE_TIYIN,
  MONTHLY_PRICE_UZS,
  SUBSCRIPTION_DURATION_MS,
  TRIAL_DURATION_MS,
  getSubscriptionAccess,
} from "@/lib/subscription";
import { DAY_MS, applyRating, createInitialState } from "@/lib/srs";
import {
  EmailAlreadyExistsError,
  awardDailyLoginXp,
  createSession,
  createUser,
  deleteSession,
  deleteSessionsForUser,
  findStoredUserByEmail,
  findUserById,
  getUserBySessionToken,
  hashPassword,
  hashSessionToken,
  loadProgress,
  resetUserProgress,
  syncProgressAndAwardXp,
  updateUserName,
  updateUserPasswordHash,
  verifyPassword,
} from "@/lib/store";
import {
  MAX_REVIEW_DELTA_PER_SYNC,
  XP_DAILY_GOAL_BONUS,
  XP_DAILY_LOGIN_BONUS,
  XP_GRAMMAR_TOPIC,
  XP_NEW_LEARNED_CARD,
  XP_PER_RATING,
  XP_VOCAB_LEARNED,
} from "@/lib/xp";

const ENV_KEYS = [
  "SQLITE_PATH",
  "DATABASE_URL",
  "POSTGRES_URL",
  "PAYME_MERCHANT_ID",
  "PAYME_SECRET_KEY",
  "PAYME_CHECKOUT_SECRET_KEY",
  "CLICK_MERCHANT_ID",
  "CLICK_SERVICE_ID",
  "CLICK_SECRET_KEY",
  "PAYMENTS_TEST_MODE",
] as const;

const savedEnv: Partial<Record<(typeof ENV_KEYS)[number], string | undefined>> = {};
const tempDir = path.join(os.tmpdir(), `lale-vitest-${randomUUID()}`);
const sqliteFile = path.join(tempDir, "test.sqlite");

const NOW = new Date(2026, 8, 10, 12, 0, 0, 0).getTime();
const PAYME_SECRET = "unit-test-payme-secret-1234567890";
const PAYME_MERCHANT = "payme-merchant-test-id";
const CLICK_SECRET = "unit-test-click-secret";
const CLICK_SERVICE = "112233";
const CLICK_MERCHANT = "445566";

beforeAll(() => {
  for (const key of ENV_KEYS) {
    savedEnv[key] = process.env[key];
    delete process.env[key];
  }
  process.env.SQLITE_PATH = sqliteFile;
});

afterAll(async () => {
  // Закрываем SQLite-хэндл из globalThis, чтобы Windows позволил удалить файл.
  const g = globalThis as typeof globalThis & {
    __laleSqliteDb?: { close(): void };
    __laleSqlitePath?: string;
    __laleSchemaReadyKey?: string;
  };
  try {
    g.__laleSqliteDb?.close();
  } catch {
    // handle уже закрыт
  }
  g.__laleSqliteDb = undefined;
  g.__laleSqlitePath = undefined;
  g.__laleSchemaReadyKey = undefined;

  for (const key of ENV_KEYS) {
    const value = savedEnv[key];
    if (value === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = value;
    }
  }

  for (const suffix of ["", "-wal", "-shm"]) {
    if (existsSync(`${sqliteFile}${suffix}`)) {
      rmSync(`${sqliteFile}${suffix}`, { force: true });
    }
  }
  if (existsSync(tempDir)) {
    rmSync(tempDir, { recursive: true, force: true });
  }
});

async function makeUser(overrides: { email?: string; name?: string; now?: number } = {}) {
  const now = overrides.now ?? NOW;
  const password = "Parol12345";
  const passwordHash = await hashPassword(password);
  const user = await createUser({
    email: overrides.email ?? `user-${randomUUID()}@example.com`,
    name: overrides.name ?? "Тестовый Ученик",
    passwordHash,
    now,
  });
  return { user, password };
}

function paymeAuth(secret = PAYME_SECRET): string {
  return `Basic ${Buffer.from(`Paycom:${secret}`, "utf8").toString("base64")}`;
}

function clickSignedBody(params: {
  clickTransId: string;
  merchantTransId: string;
  action: "0" | "1";
  merchantPrepareId?: string;
  amount?: string;
  secretKey?: string;
  extra?: Record<string, unknown>;
}): Record<string, unknown> {
  const signTime = String(Date.now());
  const amount = params.amount ?? String(MONTHLY_PRICE_UZS);
  const serviceId = CLICK_SERVICE;
  return {
    click_trans_id: params.clickTransId,
    service_id: Number(serviceId),
    merchant_trans_id: params.merchantTransId,
    ...(params.merchantPrepareId !== undefined
      ? { merchant_prepare_id: params.merchantPrepareId }
      : {}),
    amount: Number(amount),
    action: Number(params.action),
    sign_time: signTime,
    sign_string: computeClickSign({
      clickTransId: params.clickTransId,
      serviceId,
      secretKey: params.secretKey ?? CLICK_SECRET,
      merchantTransId: params.merchantTransId,
      merchantPrepareId: params.merchantPrepareId,
      amount,
      action: params.action,
      signTime,
    }),
    ...params.extra,
  };
}

describe("users, пароли и сессии (SQLite store)", () => {
  it("createUser создаёт пользователя с 60-дневным trial, нормализует email и сохраняет пустой прогресс", async () => {
    const { user, password } = await makeUser({ email: "  Student@Test.Example ", name: "  Азиза  " });
    expect(user.email).toBe("student@test.example");
    expect(user.name).toBe("Азиза");
    expect(user.role).toBe("user");
    expect(user.xp).toBe(0);
    expect(user.trialEndsAt).toBe(NOW + TRIAL_DURATION_MS);

    const stored = await findStoredUserByEmail(" STUDENT@test.example ");
    expect(stored).not.toBeNull();
    expect(stored?.passwordHash).not.toContain(password);
    expect(stored && (await verifyPassword(password, stored.passwordHash))).toBe(true);
    expect(stored && (await verifyPassword("wrong-pass-1", stored.passwordHash))).toBe(false);

    const progress = await loadProgress(user.id);
    expect(progress.trainer.progress).toEqual({});
    expect(progress.vocab.status).toEqual({});
    expect(progress.grammar.completed).toEqual({});
  });

  it("повторная регистрация того же email (в другом регистре) выбрасывает EmailAlreadyExistsError", async () => {
    const { user } = await makeUser();
    await expect(
      createUser({
        email: user.email.toUpperCase(),
        name: "Дубликат",
        passwordHash: await hashPassword("Another123"),
      }),
    ).rejects.toBeInstanceOf(EmailAlreadyExistsError);
  });

  it("updateUserName и updateUserPasswordHash обновляют профиль", async () => {
    const { user } = await makeUser();
    const renamed = await updateUserName(user.id, "  Новое Имя  ");
    expect(renamed?.name).toBe("Новое Имя");

    const newHash = await hashPassword("YangiParol99");
    await updateUserPasswordHash(user.id, newHash);
    const stored = await findStoredUserByEmail(user.email);
    expect(stored && (await verifyPassword("YangiParol99", stored.passwordHash))).toBe(true);
  });

  it("сессии хранят только SHA-256 токена, проверяют срок жизни и удаляются", async () => {
    const { user } = await makeUser();
    const session = await createSession(user.id, NOW);
    expect(session.expiresAt).toBe(NOW + SESSION_DURATION_MS);

    const found = await getUserBySessionToken(session.token, NOW + 1000);
    expect(found?.user.id).toBe(user.id);
    expect(found && "passwordHash" in found.user).toBe(false);

    // Сам токен в таблице не лежит — подстановка хэша как токена не срабатывает.
    expect(await getUserBySessionToken(hashSessionToken(session.token), NOW + 1000)).toBeNull();

    // Истёкшая сессия отклоняется.
    expect(await getUserBySessionToken(session.token, session.expiresAt)).toBeNull();

    const s1 = await createSession(user.id, NOW);
    const s2 = await createSession(user.id, NOW);
    await deleteSessionsForUser(user.id, s1.token);
    expect(await getUserBySessionToken(s2.token, NOW)).toBeNull();
    expect(await getUserBySessionToken(s1.token, NOW)).not.toBeNull();

    await deleteSession(s1.token);
    expect(await getUserBySessionToken(s1.token, NOW)).toBeNull();
  });
});

describe("XP и синхронизация прогресса на сервере", () => {
  it("бонус за вход начисляется строго один раз в календарный день", async () => {
    const { user } = await makeUser();
    const first = await awardDailyLoginXp(user.id, NOW);
    expect(first.awardedXp).toBe(XP_DAILY_LOGIN_BONUS);
    expect(first.xp).toBe(XP_DAILY_LOGIN_BONUS);

    const again = await awardDailyLoginXp(user.id, NOW + 60_000);
    expect(again.awardedXp).toBe(0);
    expect(again.xp).toBe(XP_DAILY_LOGIN_BONUS);

    const nextDay = await awardDailyLoginXp(user.id, NOW + DAY_MS);
    expect(nextDay.awardedXp).toBe(XP_DAILY_LOGIN_BONUS);
    expect(nextDay.xp).toBe(2 * XP_DAILY_LOGIN_BONUS);
  });

  it("повторение карточки даёт XP за дельту reviews + бонус первого изучения, без двойного начисления", async () => {
    const { user } = await makeUser();
    const cardId = CARDS[0]!.id;

    const t1 = applyRating(createInitialState(), cardId, "know", NOW);
    const s1 = await syncProgressAndAwardXp(user.id, { trainer: t1 }, { now: NOW });
    expect(s1.awardedXp).toBe(XP_NEW_LEARNED_CARD + XP_PER_RATING.know);
    expect(s1.xp).toBe(XP_NEW_LEARNED_CARD + XP_PER_RATING.know);
    expect(s1.levelInfo.level).toBe(1);

    // Повторная отправка того же снимка — 0 нового XP.
    const s2 = await syncProgressAndAwardXp(user.id, { trainer: t1 }, { now: NOW + 1000 });
    expect(s2.awardedXp).toBe(0);
    expect(s2.xp).toBe(s1.xp);

    // Второе повторение — только дельта reviews (без повторного card-learned).
    const t2 = applyRating(t1, cardId, "again", NOW + 2000);
    const s3 = await syncProgressAndAwardXp(user.id, { trainer: t2 }, { now: NOW + 2000 });
    expect(s3.awardedXp).toBe(XP_PER_RATING.again);
    expect(s3.progress.trainer.progress[cardId]?.reviews).toBe(2);
    expect(s3.progress.trainer.activity[dateKey(NOW)]?.reviews).toBe(2);
  });

  it("бонус за дневную цель начисляется один раз в день", async () => {
    const { user } = await makeUser();
    let state = createInitialState(10);
    for (const card of CARDS.slice(0, 10)) {
      state = applyRating(state, card.id, "know", NOW);
    }
    const result = await syncProgressAndAwardXp(user.id, { trainer: state }, { now: NOW });
    expect(result.awardedXp).toBeGreaterThanOrEqual(XP_DAILY_GOAL_BONUS);

    // В снапшоте уже 10 повторений за день — при повторной синхронизации daily-goal не дублируется.
    const repeat = await syncProgressAndAwardXp(user.id, { trainer: state }, { now: NOW + 5000 });
    expect(repeat.awardedXp).toBe(0);

    const userAfter = await findUserById(user.id);
    expect(userAfter?.xp).toBe(result.xp);
  });

  it("лимит MAX_REVIEW_DELTA_PER_SYNC ограничивает накрутку счётчика reviews за одну синхронизацию", async () => {
    const { user } = await makeUser();
    const base = createInitialState();
    const forged = {
      ...base,
      progress: {
        [CARDS[0]!.id]: {
          repetitions: 50,
          intervalDays: 30,
          ease: 2.5,
          dueAt: NOW + 30 * DAY_MS,
          lapses: 0,
          reviews: 500,
          knownCount: 500,
          lastRating: "know" as const,
          lastReviewedAt: NOW,
        },
      },
    };
    const result = await syncProgressAndAwardXp(user.id, { trainer: forged }, { now: NOW });
    const maxReviewXp = MAX_REVIEW_DELTA_PER_SYNC * XP_PER_RATING.know;
    expect(result.awardedXp).toBeLessThanOrEqual(maxReviewXp + XP_NEW_LEARNED_CARD);
  });

  it("словарь: «Выучено» даёт +10 XP один раз навсегда, снятие отметки не отнимает XP", async () => {
    const { user } = await makeUser();
    const mark = { version: 1 as const, status: { "1": "learned" as const } };
    const s1 = await syncProgressAndAwardXp(user.id, { vocab: mark }, { now: NOW });
    expect(s1.awardedXp).toBe(XP_VOCAB_LEARNED);
    expect(s1.progress.vocab.status["1"]).toBe("learned");

    // Повторная отметка — 0 XP.
    const s2 = await syncProgressAndAwardXp(user.id, { vocab: mark }, { now: NOW + 100 });
    expect(s2.awardedXp).toBe(0);

    // Снятие отметки через removedVocabIds — отметка исчезает, XP остаётся.
    const s3 = await syncProgressAndAwardXp(
      user.id,
      { vocab: { version: 1, status: {} }, removedVocabIds: ["1"] },
      { now: NOW + 200 },
    );
    expect(s3.progress.vocab.status["1"]).toBeUndefined();
    expect(s3.xp).toBe(XP_VOCAB_LEARNED);

    // Повторная отметка того же слова — дедупликация по xp_events не даёт фармить XP.
    const s4 = await syncProgressAndAwardXp(user.id, { vocab: mark }, { now: NOW + 300 });
    expect(s4.awardedXp).toBe(0);
    expect(s4.progress.vocab.status["1"]).toBe("learned");
    expect(s4.xp).toBe(XP_VOCAB_LEARNED);
  });

  it("грамматика: +25 XP за тему один раз, прогресс хранит первую дату", async () => {
    const { user } = await makeUser();
    const s1 = await syncProgressAndAwardXp(
      user.id,
      { grammar: { version: 1, completed: { verbs: NOW } } },
      { now: NOW },
    );
    expect(s1.awardedXp).toBe(XP_GRAMMAR_TOPIC);
    expect(s1.progress.grammar.completed["verbs"]).toBe(NOW);

    const earlier = NOW - 60_000;
    const s2 = await syncProgressAndAwardXp(
      user.id,
      { grammar: { version: 1, completed: { verbs: earlier } } },
      { now: NOW + 1000 },
    );
    expect(s2.awardedXp).toBe(0);
    expect(s2.progress.grammar.completed["verbs"]).toBe(earlier);
  });

  it("allowXp=false сохраняет прогресс без начисления XP (истёкшая подписка)", async () => {
    const { user } = await makeUser();
    const trainer = applyRating(createInitialState(), CARDS[1]!.id, "know", NOW);
    const result = await syncProgressAndAwardXp(
      user.id,
      { trainer },
      { now: NOW, allowXp: false },
    );
    expect(result.awardedXp).toBe(0);
    expect(result.xp).toBe(0);
    expect(result.progress.trainer.progress[CARDS[1]!.id]?.reviews).toBe(1);
  });

  it("resetUserProgress очищает прогресс выбранного раздела и не отнимает заработанный XP и не даёт перефармить его", async () => {
    const { user } = await makeUser();
    const cardId = CARDS[2]!.id;
    const trainer = applyRating(createInitialState(), cardId, "know", NOW);
    const first = await syncProgressAndAwardXp(
      user.id,
      {
        trainer,
        vocab: { version: 1, status: { "5": "learned" } },
        grammar: { version: 1, completed: { nouns: NOW } },
      },
      { now: NOW },
    );
    const earned = first.xp;
    expect(earned).toBeGreaterThan(0);

    const afterTrainerReset = await resetUserProgress(user.id, "trainer");
    expect(afterTrainerReset.trainer.progress).toEqual({});
    expect(afterTrainerReset.vocab.status["5"]).toBe("learned");
    expect(afterTrainerReset.grammar.completed["nouns"]).toBe(NOW);
    expect((await findUserById(user.id))?.xp).toBe(earned);

    // Повторная отправка старого локального снапшота после сброса не даёт повторный XP (dedupe xp_events).
    const rePush = await syncProgressAndAwardXp(user.id, { trainer }, { now: NOW + 10_000 });
    expect(rePush.awardedXp).toBe(0);
    expect(rePush.xp).toBe(earned);

    const afterAllReset = await resetUserProgress(user.id, "all");
    expect(afterAllReset.vocab.status).toEqual({});
    expect(afterAllReset.grammar.completed).toEqual({});
    expect((await findUserById(user.id))?.xp).toBe(earned);
  });
});

describe("подписка и тестовый режим платежей", () => {
  it("isPaymentsTestModeEnabled выключен при ключах Payme и без PAYMENTS_TEST_MODE=1", () => {
    process.env.PAYMENTS_TEST_MODE = "0";
    process.env.PAYME_MERCHANT_ID = "";
    expect(isPaymentsTestModeEnabled()).toBe(false);

    process.env.PAYMENTS_TEST_MODE = "1";
    expect(isPaymentsTestModeEnabled()).toBe(true);

    process.env.PAYME_MERCHANT_ID = "real-merchant";
    expect(isPaymentsTestModeEnabled()).toBe(false);
    delete process.env.PAYME_MERCHANT_ID;
    delete process.env.PAYMENTS_TEST_MODE;
  });

  it("оплата подписки сохраняет бесплатные дни trial и не суммируется дважды по одному paymentId", async () => {
    const { user } = await makeUser({ now: NOW });
    const payment = await createPendingPayment({ userId: user.id, provider: "test", now: NOW });
    expect(payment.amount).toBe(MONTHLY_PRICE_UZS);
    expect(payment.currency).toBe("UZS");
    expect(payment.status).toBe("pending");

    const paidAt = NOW + 1_000;
    await completePayment(payment.id, paidAt);
    const paidUntil = await getPaidUntil(user.id, paidAt);
    expect(paidUntil).toBe(user.trialEndsAt + SUBSCRIPTION_DURATION_MS);

    const access = getSubscriptionAccess({
      trialEndsAt: user.trialEndsAt,
      paidUntil,
      now: paidAt,
    });
    expect(access.status).toBe("active");
    expect(access.hasAccess).toBe(true);
    expect(access.endsAt).toBe(paidUntil);

    // Повторный completePayment того же платежа не продлевает ещё на 30 дней.
    await completePayment(payment.id, paidAt + 50_000);
    expect(await getPaidUntil(user.id, paidAt + 50_000)).toBe(paidUntil);

    const history = await listUserPayments(user.id, 10);
    expect(history.some((item) => item.id === payment.id && item.status === "paid")).toBe(true);
  });

  it("listUserPayments возвращает платежи только владельца", async () => {
    const a = (await makeUser()).user;
    const b = (await makeUser()).user;
    const pa = await createPendingPayment({ userId: a.id, provider: "payme", now: NOW });
    await createPendingPayment({ userId: b.id, provider: "payme", now: NOW });

    const listA = await listUserPayments(a.id, 20);
    expect(listA.map((item) => item.id)).toEqual([pa.id]);
  });
});

describe("Payme JSON-RPC callbacks", () => {
  function rpc(method: string, params: Record<string, unknown>, auth: string | null, id = 1) {
    return handlePaymeRpc({ jsonrpc: "2.0", id, method, params }, auth);
  }

  it("без ключей Payme возвращает SYSTEM_ERROR 503, с неверным паролем — UNAUTHORIZED 401", async () => {
    process.env.PAYME_MERCHANT_ID = "";
    process.env.PAYME_SECRET_KEY = PAYME_SECRET;
    const unconfigured = await rpc("CheckPerformTransaction", {}, paymeAuth());
    expect(unconfigured.status).toBe(503);
    expect(unconfigured.body.error?.code).toBe(-32400);

    process.env.PAYME_MERCHANT_ID = PAYME_MERCHANT;
    const unauthorized = await rpc(
      "CheckPerformTransaction",
      {},
      paymeAuth("wrong-secret"),
    );
    expect(unauthorized.status).toBe(401);
    expect(unauthorized.body.error?.code).toBe(-32504);
  });

  it("полный цикл CheckPerformTransaction → CreateTransaction → PerformTransaction активирует подписку", async () => {
    process.env.PAYME_MERCHANT_ID = PAYME_MERCHANT;
    process.env.PAYME_SECRET_KEY = PAYME_SECRET;

    const { user } = await makeUser({ now: NOW });
    const order = await createPendingPayment({ userId: user.id, provider: "payme", now: NOW });
    const account = { order_id: order.id };

    const wrongAmount = await rpc(
      "CheckPerformTransaction",
      { amount: 1000, account },
      paymeAuth(),
      2,
    );
    expect(wrongAmount.body.error?.code).toBe(-31001);

    const unknownOrder = await rpc(
      "CheckPerformTransaction",
      { amount: MONTHLY_PRICE_TIYIN, account: { order_id: randomUUID() } },
      paymeAuth(),
      3,
    );
    expect(unknownOrder.body.error?.code).toBe(-31050);

    const check = await rpc(
      "CheckPerformTransaction",
      { amount: MONTHLY_PRICE_TIYIN, account },
      paymeAuth(),
      4,
    );
    expect(check.body.error).toBeUndefined();
    expect(check.body.result).toEqual({ allow: true });

    const txId = `payme-tx-${randomUUID()}`;
    const createTx = await rpc(
      "CreateTransaction",
      { id: txId, time: NOW + 10_000, amount: MONTHLY_PRICE_TIYIN, account },
      paymeAuth(),
      5,
    );
    expect(createTx.body.error).toBeUndefined();
    const createdResult = createTx.body.result as { state: number; transaction: string };
    expect(createdResult.state).toBe(1);
    expect(createdResult.transaction).toBe(txId);

    const beforePerform = await getPaidUntil(user.id, NOW + 10_000);
    expect(beforePerform).toBeNull();

    const perform = await rpc("PerformTransaction", { id: txId }, paymeAuth(), 6);
    expect(perform.body.error).toBeUndefined();
    const performedResult = perform.body.result as {
      state: number;
      perform_time: number;
      transaction: string;
    };
    expect(performedResult.state).toBe(2);
    expect(performedResult.transaction).toBe(txId);
    expect(performedResult.perform_time).toBeGreaterThan(0);

    const paidUntil = await getPaidUntil(user.id);
    expect(paidUntil).not.toBeNull();
    expect(paidUntil!).toBeGreaterThan(Date.now());

    // Повторный PerformTransaction идемпотентен (perform_time не меняется).
    const repeatPerform = await rpc("PerformTransaction", { id: txId }, paymeAuth(), 7);
    expect((repeatPerform.body.result as { perform_time: number }).perform_time).toBe(
      performedResult.perform_time,
    );

    const checkTx = await rpc("CheckTransaction", { id: txId }, paymeAuth(), 8);
    expect((checkTx.body.result as { state: number }).state).toBe(2);

    const storedOrder = await getPaymentById(order.id);
    expect(storedOrder?.status).toBe("paid");
    expect(storedOrder?.externalId).toBe(txId);
  });

  it("CancelTransaction до оплаты отменяет транзакцию, PerformTransaction после отмены возвращает ошибку", async () => {
    process.env.PAYME_MERCHANT_ID = PAYME_MERCHANT;
    process.env.PAYME_SECRET_KEY = PAYME_SECRET;

    const { user } = await makeUser({ now: NOW });
    const order = await createPendingPayment({ userId: user.id, provider: "payme", now: NOW });
    const txId = `payme-cancel-${randomUUID()}`;

    await rpc(
      "CreateTransaction",
      {
        id: txId,
        time: NOW,
        amount: MONTHLY_PRICE_TIYIN,
        account: { order_id: order.id },
      },
      paymeAuth(),
      10,
    );
    const cancelled = await rpc(
      "CancelTransaction",
      { id: txId, reason: 1 },
      paymeAuth(),
      11,
    );
    expect((cancelled.body.result as { state: number }).state).toBe(-1);

    const performAfterCancel = await rpc("PerformTransaction", { id: txId }, paymeAuth(), 12);
    expect(performAfterCancel.body.error?.code).toBe(-31008);
    expect(await getPaidUntil(user.id)).toBeNull();
  });

  it("buildPaymeCheckoutUrl и decodePaymeCheckoutParams кодируют заказ и сумму 79 000 сум", () => {
    const url = buildPaymeCheckoutUrl({
      merchantId: "m-123",
      orderId: "order-456",
      callbackUrl: "https://lale-turkish.vercel.app/app/billing?paid=1",
    });
    expect(url.startsWith("https://checkout.paycom.uz/")).toBe(true);
    const decoded = decodePaymeCheckoutParams(url);
    expect(decoded["m"]).toBe("m-123");
    expect(decoded["ac.order_id"]).toBe("order-456");
    expect(decoded["a"]).toBe(String(MONTHLY_PRICE_TIYIN));
    expect(decoded["c"]).toBe("https://lale-turkish.vercel.app/app/billing?paid=1");
  });
});

describe("Click callbacks (prepare/complete)", () => {
  it("без ключей Click возвращает 503, при неверной подписи — error -1", async () => {
    delete process.env.CLICK_MERCHANT_ID;
    delete process.env.CLICK_SERVICE_ID;
    delete process.env.CLICK_SECRET_KEY;
    const notConfigured = await handleClickCallback({ action: 0 });
    expect(notConfigured.status).toBe(503);

    process.env.CLICK_MERCHANT_ID = CLICK_MERCHANT;
    process.env.CLICK_SERVICE_ID = CLICK_SERVICE;
    process.env.CLICK_SECRET_KEY = CLICK_SECRET;

    const { user } = await makeUser({ now: NOW });
    const order = await createPendingPayment({ userId: user.id, provider: "click", now: NOW });
    const badSign = await handleClickCallback(
      clickSignedBody({
        clickTransId: "900001",
        merchantTransId: order.id,
        action: "0",
        secretKey: "wrong-secret",
      }),
    );
    expect(badSign.body["error"]).toBe(-1);
    expect((await getPaymentById(order.id))?.status).toBe("pending");
  });

  it("prepare (action=0) → complete (action=1) подтверждает заказ и активирует подписку один раз", async () => {
    process.env.CLICK_MERCHANT_ID = CLICK_MERCHANT;
    process.env.CLICK_SERVICE_ID = CLICK_SERVICE;
    process.env.CLICK_SECRET_KEY = CLICK_SECRET;

    const { user } = await makeUser({ now: NOW });
    const order = await createPendingPayment({ userId: user.id, provider: "click", now: NOW });
    const expectedPrepareId = deriveClickPrepareId(order.id);

    const prepare = await handleClickCallback(
      clickSignedBody({
        clickTransId: "900010",
        merchantTransId: order.id,
        action: "0",
      }),
    );
    expect(prepare.body["error"]).toBe(0);
    expect(Number(prepare.body["merchant_prepare_id"])).toBe(expectedPrepareId);
    expect((await getPaymentById(order.id))?.status).toBe("pending");

    // Неверная сумма отклоняется до активации.
    const wrongAmount = await handleClickCallback(
      clickSignedBody({
        clickTransId: "900011",
        merchantTransId: order.id,
        action: "0",
        amount: "1000",
      }),
    );
    expect(wrongAmount.body["error"]).toBe(-2);

    const complete = await handleClickCallback(
      clickSignedBody({
        clickTransId: "900010",
        merchantTransId: order.id,
        action: "1",
        merchantPrepareId: String(expectedPrepareId),
        extra: { error: 0 },
      }),
    );
    expect(complete.body["error"]).toBe(0);
    expect((await getPaymentById(order.id))?.status).toBe("paid");

    const paidUntil = await getPaidUntil(user.id);
    expect(paidUntil).not.toBeNull();
    expect(paidUntil!).toBeGreaterThan(user.trialEndsAt);

    // Повторный prepare по оплаченному заказу возвращает -4 Already paid.
    const secondPrepare = await handleClickCallback(
      clickSignedBody({
        clickTransId: "900012",
        merchantTransId: order.id,
        action: "0",
      }),
    );
    expect(secondPrepare.body["error"]).toBe(-4);
  });

  it("complete с error < 0 отменяет платёж и не выдаёт подписку", async () => {
    process.env.CLICK_MERCHANT_ID = CLICK_MERCHANT;
    process.env.CLICK_SERVICE_ID = CLICK_SERVICE;
    process.env.CLICK_SECRET_KEY = CLICK_SECRET;

    const { user } = await makeUser({ now: NOW });
    const order = await createPendingPayment({ userId: user.id, provider: "click", now: NOW });
    const prepareId = String(deriveClickPrepareId(order.id));

    const cancelled = await handleClickCallback(
      clickSignedBody({
        clickTransId: "900020",
        merchantTransId: order.id,
        action: "1",
        merchantPrepareId: prepareId,
        extra: { error: -9 },
      }),
    );
    expect(cancelled.body["error"]).toBe(0);
    expect((await getPaymentById(order.id))?.status).toBe("cancelled");
    expect(await getPaidUntil(user.id)).toBeNull();
  });
});
