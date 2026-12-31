import { randomUUID } from "node:crypto";

import {
  MONTHLY_PRICE_CURRENCY,
  MONTHLY_PRICE_UZS,
  SUBSCRIPTION_DURATION_MS,
} from "@/lib/subscription";
import { dbExecute, dbQuery, isUniqueViolation } from "@/lib/db";

export type PaymentStatus = "pending" | "paid" | "cancelled";

export interface PaymentRecord {
  id: string;
  userId: string;
  provider: string;
  amount: number;
  currency: string;
  status: PaymentStatus;
  externalId: string | null;
  externalState: number | null;
  providerTime: number | null;
  performTime: number | null;
  cancelTime: number | null;
  reason: number | null;
  createdAt: number;
  updatedAt: number;
  paidAt: number | null;
}

interface PaymentRow {
  id: string;
  user_id: string;
  provider: string;
  amount: number | string;
  currency: string;
  status: string;
  external_id: string | null;
  external_state: number | string | null;
  provider_time: number | string | null;
  perform_time: number | string | null;
  cancel_time: number | string | null;
  reason: number | string | null;
  created_at: number | string;
  updated_at: number | string;
  paid_at: number | string | null;
}

function num(value: number | string): number {
  return typeof value === "number" ? value : Number(value);
}

function nullableNum(value: number | string | null): number | null {
  return value === null ? null : num(value);
}

function mapPayment(row: PaymentRow): PaymentRecord {
  return {
    id: row.id,
    userId: row.user_id,
    provider: row.provider,
    amount: num(row.amount),
    currency: row.currency,
    status:
      row.status === "paid"
        ? "paid"
        : row.status === "cancelled"
          ? "cancelled"
          : "pending",
    externalId: row.external_id,
    externalState: nullableNum(row.external_state),
    providerTime: nullableNum(row.provider_time),
    performTime: nullableNum(row.perform_time),
    cancelTime: nullableNum(row.cancel_time),
    reason: nullableNum(row.reason),
    createdAt: num(row.created_at),
    updatedAt: num(row.updated_at),
    paidAt: nullableNum(row.paid_at),
  };
}

const PAYMENT_SELECT =
  "SELECT id, user_id, provider, amount, currency, status, external_id, external_state, provider_time, perform_time, cancel_time, reason, created_at, updated_at, paid_at FROM payments";

export function getPaymeMerchantId(): string {
  return process.env.PAYME_MERCHANT_ID?.trim() ?? "";
}

export function getPaymeSecretKey(): string {
  return (
    process.env.PAYME_SECRET_KEY?.trim() ||
    process.env.PAYME_CHECKOUT_SECRET_KEY?.trim() ||
    ""
  );
}

export function isPaymeConfigured(): boolean {
  return Boolean(getPaymeMerchantId() && getPaymeSecretKey());
}

export function getClickConfig(): {
  merchantId: string;
  serviceId: string;
  secretKey: string;
} {
  return {
    merchantId: process.env.CLICK_MERCHANT_ID?.trim() ?? "",
    serviceId: process.env.CLICK_SERVICE_ID?.trim() ?? "",
    secretKey: process.env.CLICK_SECRET_KEY?.trim() ?? "",
  };
}

export function isClickConfigured(): boolean {
  const { merchantId, serviceId, secretKey } = getClickConfig();
  return Boolean(merchantId && serviceId && secretKey);
}

/**
 * Явный тестовый режим для проверки интерфейса подписки без реальных денег.
 * Работает только при PAYMENTS_TEST_MODE=1 И отсутствии ключей Payme —
 * в реальном платёжном контуре тестовая активация физически недоступна.
 */
export function isPaymentsTestModeEnabled(): boolean {
  return process.env.PAYMENTS_TEST_MODE === "1" && !getPaymeMerchantId();
}

export async function getPaidUntil(
  userId: string,
  now = Date.now(),
): Promise<number | null> {
  await dbExecute(
    "UPDATE subscriptions SET status = 'expired', updated_at = $1 WHERE user_id = $2 AND status = 'active' AND expires_at <= $1",
    [now, userId],
  );

  const rows = await dbQuery<{ max_exp: number | string | null }>(
    "SELECT MAX(expires_at) AS max_exp FROM subscriptions WHERE user_id = $1 AND status = 'active' AND expires_at > $2",
    [userId, now],
  );

  const value = rows[0]?.max_exp;
  return value === null || value === undefined ? null : num(value);
}

export async function createPendingPayment(input: {
  userId: string;
  provider: "payme" | "click" | "test";
  now?: number;
}): Promise<PaymentRecord> {
  const now = input.now ?? Date.now();
  const id = randomUUID();

  await dbExecute(
    `INSERT INTO payments (id, user_id, provider, amount, currency, status, created_at, updated_at)
     VALUES ($1, $2, $3, $4, $5, 'pending', $6, $6)`,
    [id, input.userId, input.provider, MONTHLY_PRICE_UZS, MONTHLY_PRICE_CURRENCY, now],
  );

  const created = await getPaymentById(id);
  if (!created) {
    throw new Error("Не удалось создать платёж");
  }
  return created;
}

export async function getPaymentById(id: string): Promise<PaymentRecord | null> {
  const rows = await dbQuery<PaymentRow>(
    `${PAYMENT_SELECT} WHERE id = $1 LIMIT 1`,
    [id],
  );
  const row = rows[0];
  return row ? mapPayment(row) : null;
}

export async function getPaymentByExternalId(
  provider: string,
  externalId: string,
): Promise<PaymentRecord | null> {
  const rows = await dbQuery<PaymentRow>(
    `${PAYMENT_SELECT} WHERE provider = $1 AND external_id = $2 LIMIT 1`,
    [provider, externalId],
  );
  const row = rows[0];
  return row ? mapPayment(row) : null;
}

/**
 * Активирует подписку по оплаченному платежу строго один раз (по payment_id).
 * Оплаченные месяцы добавляются к концу текущей подписки или остатка trial —
 * пользователь не теряет уже оплаченные или бесплатные дни.
 */
export async function activateSubscriptionForPayment(
  paymentId: string,
  now = Date.now(),
): Promise<{ expiresAt: number; alreadyActive: boolean }> {
  const existing = await dbQuery<{ expires_at: number | string }>(
    "SELECT expires_at FROM subscriptions WHERE payment_id = $1 AND status = 'active' LIMIT 1",
    [paymentId],
  );

  if (existing[0]) {
    return { expiresAt: num(existing[0].expires_at), alreadyActive: true };
  }

  const payment = await getPaymentById(paymentId);
  if (!payment || payment.status !== "paid") {
    throw new Error("Подписка активируется только по оплаченному платежу");
  }

  const userRows = await dbQuery<{ trial_ends_at: number | string }>(
    "SELECT trial_ends_at FROM users WHERE id = $1 LIMIT 1",
    [payment.userId],
  );
  const trialEndsAt = userRows[0] ? num(userRows[0].trial_ends_at) : now;
  const paidUntil = await getPaidUntil(payment.userId, now);
  const base = Math.max(now, paidUntil ?? 0, trialEndsAt);
  const expiresAt = base + SUBSCRIPTION_DURATION_MS;

  try {
    await dbExecute(
      `INSERT INTO subscriptions (id, user_id, payment_id, provider, status, starts_at, expires_at, created_at, updated_at)
       VALUES ($1, $2, $3, $4, 'active', $5, $6, $7, $7)`,
      [randomUUID(), payment.userId, payment.id, payment.provider, now, expiresAt, now],
    );
  } catch (error) {
    if (isUniqueViolation(error)) {
      const retry = await dbQuery<{ expires_at: number | string }>(
        "SELECT expires_at FROM subscriptions WHERE payment_id = $1 LIMIT 1",
        [paymentId],
      );
      if (retry[0]) {
        return { expiresAt: num(retry[0].expires_at), alreadyActive: true };
      }
    }
    throw error;
  }

  return { expiresAt, alreadyActive: false };
}

export async function attachExternalTransaction(
  paymentId: string,
  externalId: string,
  providerTime: number,
  now = Date.now(),
): Promise<PaymentRecord | null> {
  await dbExecute(
    `UPDATE payments
     SET external_id = $1, external_state = 1, provider_time = $2, updated_at = $3
     WHERE id = $4 AND status = 'pending'`,
    [externalId, providerTime, now, paymentId],
  );
  return getPaymentById(paymentId);
}

export async function completePayment(
  paymentId: string,
  now = Date.now(),
): Promise<PaymentRecord | null> {
  await dbExecute(
    `UPDATE payments
     SET status = 'paid', external_state = 2,
         perform_time = COALESCE(perform_time, $1),
         paid_at = COALESCE(paid_at, $1),
         cancel_time = NULL,
         reason = NULL,
         updated_at = $1
     WHERE id = $2 AND status <> 'cancelled'`,
    [now, paymentId],
  );

  const updated = await getPaymentById(paymentId);
  if (updated && updated.status === "paid") {
    await activateSubscriptionForPayment(paymentId, now);
  }

  return updated;
}

export async function cancelPayment(
  paymentId: string,
  reason: number | null,
  now = Date.now(),
): Promise<PaymentRecord | null> {
  const current = await getPaymentById(paymentId);
  if (!current) {
    return null;
  }

  const nextState = current.status === "paid" ? -2 : -1;

  await dbExecute(
    `UPDATE payments
     SET status = 'cancelled', external_state = $1, cancel_time = COALESCE(cancel_time, $2),
         reason = COALESCE(reason, $3), updated_at = $2
     WHERE id = $4`,
    [nextState, now, reason, paymentId],
  );

  if (nextState === -2) {
    await dbExecute(
      "UPDATE subscriptions SET status = 'revoked', expires_at = $1, updated_at = $1 WHERE payment_id = $2",
      [now, paymentId],
    );
  }

  return getPaymentById(paymentId);
}

export async function listUserPayments(
  userId: string,
  limit = 20,
): Promise<PaymentRecord[]> {
  const safeLimit = Math.min(100, Math.max(1, Math.floor(limit)));
  const rows = await dbQuery<PaymentRow>(
    `${PAYMENT_SELECT} WHERE user_id = $1 ORDER BY created_at DESC LIMIT ${safeLimit}`,
    [userId],
  );
  return rows.map(mapPayment);
}
