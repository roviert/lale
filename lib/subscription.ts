import { DAY_MS } from "@/lib/srs";

/** 2 месяца бесплатного пробного периода с момента регистрации (60 дней). */
export const TRIAL_DAYS = 60;
export const TRIAL_DURATION_MS = TRIAL_DAYS * DAY_MS;

/** Длительность одного оплаченного месяца подписки. */
export const SUBSCRIPTION_DAYS = 30;
export const SUBSCRIPTION_DURATION_MS = SUBSCRIPTION_DAYS * DAY_MS;

/** Цена подписки после бесплатного периода — 79 000 сум (UZS) в месяц. */
export const MONTHLY_PRICE_UZS = 79_000;
export const MONTHLY_PRICE_CURRENCY = "UZS";
/** Payme принимает сумму в тийинах (1 сум = 100 тийин). */
export const MONTHLY_PRICE_TIYIN = MONTHLY_PRICE_UZS * 100;
/** ISO 4217 numeric code для узбекского сума — 860 (используется Payme). */
export const UZS_ISO_NUMERIC = 860;

export const PRICING_LABEL = "79 000 сум / месяц";
export const TRIAL_LABEL = "2 месяца бесплатно";

export function formatUzs(amount: number): string {
  const rounded = Math.round(amount);
  const grouped = String(Math.abs(rounded)).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return `${rounded < 0 ? "-" : ""}${grouped} сум`;
}

export function formatRuDate(timestamp: number): string {
  const date = new Date(timestamp);
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();
  return `${day}.${month}.${year}`;
}

export type SubscriptionStatus = "trialing" | "active" | "expired";

export interface SubscriptionAccess {
  status: SubscriptionStatus;
  hasAccess: boolean;
  /** Дата, до которой действует текущий доступ (timestamp ms). */
  endsAt: number;
  /** Полных/округлённых вверх дней до конца доступа (0, если доступ истёк). */
  daysLeft: number;
  label: string;
  hint: string;
}

export function computeTrialEndsAt(createdAt: number): number {
  return createdAt + TRIAL_DURATION_MS;
}

/**
 * Считает текущий доступ пользователя:
 * - активная оплаченная подписка или незакончившийся trial → hasAccess = true;
 * - после окончания trial без оплаченной подписки → hasAccess = false.
 * Оплаченная подписка и trial не суммируются дважды: доступ действует до
 * более поздней из двух дат, поэтому ранняя оплата не сжигает trial.
 */
export function getSubscriptionAccess(input: {
  trialEndsAt: number;
  paidUntil: number | null;
  now: number;
}): SubscriptionAccess {
  const { trialEndsAt, now } = input;
  const paidUntil =
    input.paidUntil !== null && Number.isFinite(input.paidUntil)
      ? input.paidUntil
      : null;

  if (paidUntil !== null && paidUntil > now) {
    const endsAt = Math.max(paidUntil, trialEndsAt);
    const daysLeft = Math.max(1, Math.ceil((endsAt - now) / DAY_MS));
    return {
      status: "active",
      hasAccess: true,
      endsAt,
      daysLeft,
      label: "Подписка активна",
      hint: `Оплаченный доступ до конца периода · осталось ${daysLeft} дн.`,
    };
  }

  if (trialEndsAt > now) {
    const daysLeft = Math.max(1, Math.ceil((trialEndsAt - now) / DAY_MS));
    return {
      status: "trialing",
      hasAccess: true,
      endsAt: trialEndsAt,
      daysLeft,
      label: "Бесплатный период",
      hint: `2 месяца бесплатно с регистрации · осталось ${daysLeft} дн.`,
    };
  }

  return {
    status: "expired",
    hasAccess: false,
    endsAt: trialEndsAt,
    daysLeft: 0,
    label: "Бесплатный период завершён",
    hint: "Продлите подписку за 79 000 сум в месяц, чтобы снова открыть разделы обучения.",
  };
}
