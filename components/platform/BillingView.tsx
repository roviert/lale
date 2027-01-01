"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { useAccount } from "@/components/platform/account-context";
import {
  CheckIcon,
  ClockIcon,
  CreditCardIcon,
  CrownIcon,
  ShieldCheckIcon,
  SparkleIcon,
} from "@/components/ui/Icons";
import { formatDaysShort } from "@/lib/format";
import {
  MONTHLY_PRICE_UZS,
  SUBSCRIPTION_DAYS,
  TRIAL_DAYS,
  formatRuDate,
  formatUzs,
  type SubscriptionAccess,
} from "@/lib/subscription";

interface BillingPaymentItem {
  id: string;
  provider: string;
  amount: number;
  status: "pending" | "paid" | "cancelled";
  createdAt: number;
  paidAt: number | null;
}

export interface BillingViewProps {
  initialAccess: SubscriptionAccess;
  initialPaidUntil: number | null;
  trialEndsAt: number;
  testModeEnabled: boolean;
  payments: BillingPaymentItem[];
  paidJustNow: boolean;
  expiredNotice: boolean;
}

const PROVIDER_LABELS: Record<string, string> = {
  payme: "Payme",
  click: "Click",
  test: "Тестовый платёж",
};

export function BillingView({
  trialEndsAt,
  testModeEnabled,
  payments,
  paidJustNow,
  expiredNotice,
}: BillingViewProps) {
  const router = useRouter();
  const { access, refreshAccount } = useAccount();
  const [pendingProvider, setPendingProvider] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(
    paidJustNow
      ? "Оплата прошла! Если доступ не обновился автоматически, обновите страницу через минуту."
      : null,
  );
  const [history, setHistory] = useState<BillingPaymentItem[]>(payments);

  async function handleCheckout(provider: "payme" | "click"): Promise<void> {
    if (pendingProvider) {
      return;
    }
    setError(null);
    setSuccessMessage(null);
    setPendingProvider(provider);

    try {
      const response = await fetch("/api/payments/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ provider }),
      });
      const data = (await response.json().catch(() => null)) as {
        ok?: boolean;
        url?: string;
        error?: string;
      } | null;

      if (!response.ok || !data?.ok || !data.url) {
        setError(
          data?.error ??
            "Не удалось создать счёт на оплату. Попробуйте ещё раз чуть позже.",
        );
        setPendingProvider(null);
        return;
      }

      window.location.assign(data.url);
    } catch {
      setError("Нет соединения с сервером. Проверьте интернет и попробуйте снова.");
      setPendingProvider(null);
    }
  }

  async function handleTestActivate(): Promise<void> {
    if (pendingProvider) {
      return;
    }
    setError(null);
    setSuccessMessage(null);
    setPendingProvider("test");

    try {
      const response = await fetch("/api/payments/test-activate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: "{}",
      });
      const data = (await response.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
      } | null;

      if (!response.ok || !data?.ok) {
        setError(data?.error ?? "Не удалось выполнить тестовую активацию.");
        setPendingProvider(null);
        return;
      }

      await refreshAccount();

      const paymentId =
        (data as { paymentId?: string } | null)?.paymentId ??
        `local-${Date.now()}`;
      setHistory((prev) =>
        prev.some((item) => item.id === paymentId)
          ? prev
          : [
              {
                id: paymentId,
                provider: "test",
                amount: MONTHLY_PRICE_UZS,
                status: "paid",
                createdAt: Date.now(),
                paidAt: Date.now(),
              },
              ...prev,
            ],
      );
      setSuccessMessage(
        `Подписка активирована на ${SUBSCRIPTION_DAYS} дней! Срок действия продлён, бесплатные дни сохранены.`,
      );
      setPendingProvider(null);
      router.refresh();
    } catch {
      setError("Нет соединения с сервером. Попробуйте ещё раз.");
      setPendingProvider(null);
    }
  }

  const statusBadgeText =
    access.status === "trialing"
      ? `Бесплатный период · ещё ${formatDaysShort(access.daysLeft)}`
      : access.status === "active"
        ? `Подписка активна до ${formatRuDate(access.endsAt)}`
        : "Бесплатный период завершён";

  return (
    <div className="space-y-6" data-testid="billing-page">
      <header>
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent">
          Подписка · 2 месяца бесплатно, затем {formatUzs(MONTHLY_PRICE_UZS)} в месяц
        </p>
        <h1 className="mt-2 font-display text-2xl font-semibold tracking-[-0.035em] text-ink sm:text-4xl">
          Подписка и оплата
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted sm:text-base">
          Первые {TRIAL_DAYS} дней (2 месяца) с момента регистрации — бесплатно, карта не нужна. Далее — {formatUzs(MONTHLY_PRICE_UZS)} за 30 дней доступа через Payme или Click. Автосписаний нет.
        </p>
      </header>

      {expiredNotice ? (
        <div
          role="alert"
          data-testid="billing-expired-notice"
          className="rounded-2xl border border-accent/40 bg-accent-soft px-5 py-4 text-sm font-semibold leading-relaxed text-ink"
        >
          Ваш бесплатный период закончился. Оплатите месяц доступа ниже — весь ваш прогресс, уровень и очки XP сохранены и сразу станут доступны.
        </div>
      ) : null}

      {successMessage ? (
        <div
          role="status"
          data-testid="billing-success"
          className="flex items-start gap-3 rounded-2xl border border-good/35 bg-surface px-5 py-4 text-sm font-semibold leading-relaxed text-ink"
        >
          <CheckIcon className="mt-0.5 h-5 w-5 shrink-0 text-good" />
          <span>{successMessage}</span>
        </div>
      ) : null}

      {error ? (
        <div
          role="alert"
          data-testid="billing-error"
          className="rounded-2xl border border-accent/40 bg-accent-soft px-5 py-4 text-sm font-semibold leading-relaxed text-ink"
        >
          {error}
        </div>
      ) : null}

      <div className="grid gap-5 lg:grid-cols-[1.1fr_1fr]">
        <section className="rounded-[1.75rem] border border-line bg-surface p-6 shadow-soft sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-bold uppercase tracking-[0.14em] text-muted">
              Текущий статус
            </span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                access.hasAccess
                  ? "bg-surface-2 text-good"
                  : "bg-accent-soft text-accent"
              }`}
              data-testid="billing-status"
              data-status={access.status}
            >
              <ClockIcon className="h-3.5 w-3.5" />
              {access.label}
            </span>
          </div>

          <p className="mt-5 font-display text-xl font-semibold text-ink sm:text-2xl" data-testid="billing-status-text">
            {statusBadgeText}
          </p>
          <p className="mt-2 text-sm text-muted">{access.hint}</p>

          <dl className="mt-6 space-y-3 rounded-2xl bg-bg/70 p-4 text-xs sm:text-sm">
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted">Бесплатные 2 месяца до</dt>
              <dd className="font-bold text-ink">{formatRuDate(trialEndsAt)}</dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted">Доступ действует до</dt>
              <dd className="font-bold text-ink" data-testid="billing-ends-at">
                {access.hasAccess ? formatRuDate(access.endsAt) : "—"}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted">Стоимость продления</dt>
              <dd className="font-extrabold text-ink" data-testid="billing-price">
                {formatUzs(MONTHLY_PRICE_UZS)} / {SUBSCRIPTION_DAYS} дней
              </dd>
            </div>
          </dl>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => void handleCheckout("payme")}
              disabled={Boolean(pendingProvider)}
              data-testid="billing-payme-button"
              className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-accent px-5 text-sm font-extrabold text-on-accent shadow-soft transition-colors hover:bg-accent-strong disabled:opacity-60"
            >
              <CreditCardIcon className="h-4 w-4" />
              {pendingProvider === "payme" ? "Создаём счёт…" : "Оплатить через Payme"}
            </button>
            <button
              type="button"
              onClick={() => void handleCheckout("click")}
              disabled={Boolean(pendingProvider)}
              data-testid="billing-click-button"
              className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-ink px-5 text-sm font-bold text-bg transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              <CreditCardIcon className="h-4 w-4" />
              {pendingProvider === "click" ? "Создаём счёт…" : "Оплатить через Click"}
            </button>
          </div>

          {testModeEnabled ? (
            <div className="mt-4 rounded-2xl border border-dashed border-line-strong bg-bg/60 p-4">
              <p className="text-xs font-semibold text-muted">
                Тестовый режим (включается переменной <code>PAYMENTS_TEST_MODE=1</code> при отсутствии Payme merchant):
              </p>
              <button
                type="button"
                onClick={() => void handleTestActivate()}
                disabled={Boolean(pendingProvider)}
                data-testid="billing-test-activate"
                className="mt-3 inline-flex h-10 w-full items-center justify-center gap-2 rounded-full border border-accent bg-surface px-4 text-xs font-bold text-accent transition-colors hover:bg-accent-soft disabled:opacity-60"
              >
                <SparkleIcon className="h-3.5 w-3.5" />
                {pendingProvider === "test"
                  ? "Активируем подписку…"
                  : "Тестовая оплата 1 месяца (без списания денег)"}
              </button>
            </div>
          ) : null}
        </section>

        <div className="space-y-5">
          <section className="rounded-[1.75rem] border border-line bg-surface p-6 shadow-soft">
            <div className="flex items-center gap-2.5">
              <CrownIcon className="h-5 w-5 text-accent" />
              <h2 className="font-display text-lg font-semibold text-ink">
                Что входит в подписку
              </h2>
            </div>
            <ul className="mt-4 space-y-2.5 text-xs leading-relaxed text-ink-soft sm:text-sm">
              {[
                "Тренажёр 84 карточек в 7 колодах с интервальным повторением",
                "Словарь 5000 слов с отметками и озвучкой каждого слова",
                "Все темы грамматики: времена, падежи, местоимения",
                "Азбука из 29 букв с произношением",
                "Очки XP, уровни и синхронизация между устройствами",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-good" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <p className="mt-4 flex items-start gap-2 rounded-xl bg-bg/70 p-3 text-xs text-muted">
              <ShieldCheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-good" />
              Оплачивая заранее, вы не теряете остаток бесплатных дней: новые 30 дней добавляются к текущей дате окончания доступа.
            </p>
            <Link
              href="/pricing"
              className="mt-4 inline-flex text-xs font-bold text-accent hover:underline"
            >
              Подробнее на странице тарифов →
            </Link>
          </section>

          <section className="rounded-[1.75rem] border border-line bg-surface p-6 shadow-soft" data-testid="billing-history">
            <h2 className="font-display text-base font-semibold text-ink">
              История платежей
            </h2>
            {history.length === 0 ? (
              <p className="mt-3 text-xs text-muted" data-testid="billing-history-empty">
                Платежей пока не было. Бесплатный период не требует привязки карты.
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-line text-xs">
                {history.map((payment) => (
                  <li key={payment.id} className="flex items-center justify-between gap-3 py-3">
                    <div>
                      <p className="font-bold text-ink">
                        {PROVIDER_LABELS[payment.provider] ?? payment.provider}
                      </p>
                      <p className="text-muted">{formatRuDate(payment.createdAt)}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-ink tabular-nums">
                        {formatUzs(payment.amount)}
                      </p>
                      <p
                        className={
                          payment.status === "paid" ? "text-good" : "text-muted"
                        }
                      >
                        {payment.status === "paid"
                          ? "Оплачен"
                          : payment.status === "cancelled"
                            ? "Отменён"
                            : "Ожидает оплаты"}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
