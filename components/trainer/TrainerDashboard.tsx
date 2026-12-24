"use client";

import { useState, type ReactNode } from "react";

import { DECK_TONE_CLASSES } from "@/components/trainer/deckTones";
import type { TrainerController } from "@/components/trainer/useTrainer";
import {
  AlertIcon,
  CheckIcon,
  PlayIcon,
  RotateCcwIcon,
} from "@/components/ui/Icons";
import { CARDS, DECKS } from "@/data/cards";
import { cn } from "@/lib/cn";
import { pluralizeRu } from "@/lib/format";
import { DAILY_GOALS } from "@/lib/srs";

interface StatCardProps {
  label: string;
  value: string;
  suffix?: string;
  hint: string;
  footer?: ReactNode;
}

function StatCard({ label, value, suffix, hint, footer }: StatCardProps) {
  return (
    <div className="flex flex-col rounded-3xl border border-line bg-bg/45 p-4 sm:p-5">
      <p className="text-[0.66rem] font-bold uppercase leading-snug tracking-[0.12em] text-muted sm:text-[0.7rem]">
        {label}
      </p>
      <div className="mt-2.5 flex flex-wrap items-baseline gap-x-1.5 gap-y-1">
        <span className="font-display text-2xl font-semibold leading-none tracking-[-0.04em] text-ink sm:text-[1.85rem]">
          {value}
        </span>
        {suffix ? (
          <span className="text-xs font-semibold text-muted sm:text-sm">
            {suffix}
          </span>
        ) : null}
      </div>
      {footer}
      <p className="mt-2 text-[0.68rem] leading-snug text-muted sm:text-xs">
        {hint}
      </p>
    </div>
  );
}

interface ProgressRingProps {
  value: number;
  label: string;
  children: ReactNode;
}

function ProgressRing({ value, label, children }: ProgressRingProps) {
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.min(1, Math.max(0, value));
  const offset = circumference * (1 - clamped);
  const isComplete = clamped >= 1;

  return (
    <div
      className="relative h-[4.75rem] w-[4.75rem] shrink-0"
      role="img"
      aria-label={label}
    >
      <svg viewBox="0 0 80 80" className="h-full w-full -rotate-90">
        <circle
          cx="40"
          cy="40"
          r={radius}
          fill="none"
          stroke="var(--surface-2)"
          strokeWidth="7"
        />
        <circle
          cx="40"
          cy="40"
          r={radius}
          fill="none"
          stroke={isComplete ? "var(--good)" : "var(--accent)"}
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-[stroke-dashoffset,stroke] duration-700 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        {children}
      </div>
    </div>
  );
}

export function TrainerDashboard({
  trainer,
}: {
  trainer: TrainerController;
}) {
  const [isResetConfirmOpen, setIsResetConfirmOpen] = useState(false);
  const { dashboard, state } = trainer;
  const goalReached = dashboard.remainingToday === 0;
  const maxWeeklyReviews = Math.max(
    1,
    ...dashboard.weekly.map((day) => day.reviews),
  );
  const learnedPercent =
    CARDS.length > 0
      ? Math.min(100, Math.round((dashboard.learned / CARDS.length) * 100))
      : 0;
  const isMixedDisabled = dashboard.mixed.mode === "unavailable";

  function handleReset(): void {
    trainer.resetProgress();
    setIsResetConfirmOpen(false);
  }

  return (
    <div className="p-5 sm:p-8 lg:p-10" data-testid="trainer-dashboard">
      {trainer.storageError ? (
        <div
          role="alert"
          className="mb-6 flex items-start gap-3 rounded-2xl border border-accent/30 bg-accent-soft px-4 py-3 text-sm leading-relaxed text-ink"
        >
          <AlertIcon className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
          <p>{trainer.storageError}</p>
        </div>
      ) : null}

      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-xl">
          <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-accent">
            <span className="h-1.5 w-1.5 rounded-full bg-accent" />
            Merhaba!
          </p>
          <h3 className="mt-3 font-display text-[1.65rem] font-semibold leading-[1.15] tracking-[-0.04em] text-ink sm:text-[2rem]">
            Ваш прогресс
          </h3>
          <p className="mt-3 text-sm leading-relaxed text-muted sm:text-[0.95rem]">
            Короткий подход сегодня — и слова перейдут в долгую память.
            Алгоритм сам подскажет, что повторить.
          </p>
        </div>

        <button
          type="button"
          onClick={() => trainer.start()}
          disabled={isMixedDisabled}
          data-testid="start-mixed"
          className={cn(
            "group inline-flex w-full shrink-0 items-center gap-3.5 rounded-[1.4rem] bg-ink px-5 py-4 text-left text-bg transition-all sm:w-auto sm:min-w-[17rem]",
            isMixedDisabled
              ? "cursor-not-allowed opacity-50"
              : "hover:-translate-y-0.5 hover:shadow-soft",
          )}
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-bg/15">
            {dashboard.mixed.mode === "practice" ? (
              <RotateCcwIcon className="h-[1.15rem] w-[1.15rem]" />
            ) : (
              <PlayIcon className="ml-0.5 h-4 w-4" />
            )}
          </span>
          <span className="flex min-w-0 flex-col">
            <span className="text-[0.95rem] font-extrabold leading-snug">
              {dashboard.mixed.title}
            </span>
            <span className="mt-0.5 text-[0.7rem] font-medium leading-snug text-bg/70">
              {dashboard.mixed.hint}
            </span>
          </span>
        </button>
      </div>

      <div className="mt-7 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Изучено слов"
          value={String(dashboard.learned)}
          suffix={`из ${CARDS.length}`}
          hint={
            dashboard.learned === 0
              ? "Первое слово — уже сегодня"
              : "Слова с успешным повторением"
          }
          footer={
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface-2">
              <div
                className="h-full rounded-full bg-accent transition-[width] duration-700"
                style={{ width: `${learnedPercent}%` }}
              />
            </div>
          }
        />
        <StatCard
          label="Серия дней"
          value={String(dashboard.streak)}
          suffix={pluralizeRu(dashboard.streak, ["день", "дня", "дней"])}
          hint={
            dashboard.streak > 0
              ? "Подряд без пропусков"
              : "Начните серию сегодня"
          }
        />
        <StatCard
          label="Точность"
          value={
            dashboard.accuracy === null ? "—" : `${dashboard.accuracy}%`
          }
          hint={
            dashboard.accuracy === null
              ? "Появится после первых ответов"
              : "Доля ответов «Знаю»"
          }
        />
        <StatCard
          label="Цель на сегодня"
          value={`${Math.min(dashboard.reviewsToday, state.dailyGoal)} / ${state.dailyGoal}`}
          hint={goalReached ? "Цель выполнена" : "Карточек уже повторено"}
          footer={
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface-2">
              <div
                className={cn(
                  "h-full rounded-full transition-[width] duration-700",
                  goalReached ? "bg-good" : "bg-accent",
                )}
                style={{ width: `${Math.round(dashboard.goalFraction * 100)}%` }}
              />
            </div>
          }
        />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,0.82fr)_minmax(0,1.18fr)]">
        <div className="flex flex-col gap-5">
          <section
            aria-labelledby="goal-heading"
            className="rounded-3xl border border-line bg-bg/45 p-5 sm:p-6"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h4
                  id="goal-heading"
                  className="font-display text-base font-semibold tracking-[-0.02em] text-ink"
                >
                  Цель дня
                </h4>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">
                  {goalReached
                    ? "Готово! Можно продолжить сверх цели."
                    : `Осталось ${dashboard.remainingToday} ${pluralizeRu(dashboard.remainingToday, ["карточка", "карточки", "карточек"])}.`}
                </p>
              </div>
              <ProgressRing
                value={dashboard.goalFraction}
                label={`Выполнено ${Math.min(dashboard.reviewsToday, state.dailyGoal)} из ${state.dailyGoal} карточек`}
              >
                <span className="font-display text-[0.95rem] font-semibold leading-none text-ink">
                  {Math.min(dashboard.reviewsToday, state.dailyGoal)}
                  <span className="text-[0.68rem] font-medium text-muted">
                    /{state.dailyGoal}
                  </span>
                </span>
              </ProgressRing>
            </div>

            <div className="mt-5">
              <p className="text-[0.68rem] font-bold uppercase tracking-[0.14em] text-muted">
                Карточек в день
              </p>
              <div
                role="group"
                aria-label="Ежедневная цель"
                className="mt-2.5 inline-flex rounded-full border border-line bg-surface p-1"
              >
                {DAILY_GOALS.map((goal) => {
                  const isActive = state.dailyGoal === goal;

                  return (
                    <button
                      key={goal}
                      type="button"
                      onClick={() => trainer.setDailyGoal(goal)}
                      aria-pressed={isActive}
                      className={cn(
                        "h-9 w-12 rounded-full text-sm font-bold transition-colors sm:w-14",
                        isActive
                          ? "bg-ink text-bg"
                          : "text-muted hover:text-ink",
                      )}
                    >
                      {goal}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-5 border-t border-line pt-4">
              {isResetConfirmOpen ? (
                <div
                  role="group"
                  aria-label="Подтверждение сброса прогресса"
                  className="rounded-2xl border border-accent/25 bg-accent-soft/70 p-4"
                >
                  <p className="text-sm font-bold text-ink">
                    Удалить весь прогресс?
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-muted">
                    Слова, серия и история тренировок начнутся заново. Это
                    действие нельзя отменить.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={handleReset}
                      data-testid="confirm-reset"
                      className="h-9 rounded-full bg-accent px-4 text-xs font-bold text-on-accent transition-colors hover:bg-accent-strong"
                    >
                      Да, удалить
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsResetConfirmOpen(false)}
                      className="h-9 rounded-full border border-line-strong bg-surface px-4 text-xs font-bold text-ink transition-colors hover:border-ink"
                    >
                      Отмена
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsResetConfirmOpen(true)}
                  className="inline-flex items-center gap-2 rounded-full text-xs font-semibold text-muted transition-colors hover:text-accent"
                >
                  <RotateCcwIcon className="h-3.5 w-3.5" />
                  Сбросить прогресс
                </button>
              )}
            </div>
          </section>

          <section
            aria-labelledby="weekly-heading"
            className="flex flex-1 flex-col rounded-3xl border border-line bg-bg/45 p-5 sm:p-6"
          >
            <div className="flex items-center justify-between gap-3">
              <h4
                id="weekly-heading"
                className="font-display text-base font-semibold tracking-[-0.02em] text-ink"
              >
                За неделю
              </h4>
              <span className="text-xs font-semibold text-muted">
                {dashboard.weekTotal}{" "}
                {pluralizeRu(dashboard.weekTotal, [
                  "повторение",
                  "повторения",
                  "повторений",
                ])}
              </span>
            </div>

            <div className="mt-5 flex h-32 items-end gap-1.5 sm:gap-3">
              {dashboard.weekly.map((day) => {
                const heightPercent =
                  day.reviews === 0
                    ? 5
                    : Math.max(10, Math.round((day.reviews / maxWeeklyReviews) * 100));

                return (
                  <div
                    key={day.key}
                    className="flex h-full flex-1 flex-col items-center justify-end gap-2"
                  >
                    <div className="flex w-full flex-1 items-end justify-center">
                      <div
                        title={`${day.label}: ${day.reviews}`}
                        className={cn(
                          "w-full max-w-6 rounded-t-full rounded-b-md transition-[height] duration-500",
                          day.isToday
                            ? "bg-accent"
                            : day.reviews > 0
                              ? "bg-ink/20 dark:bg-bg/25"
                              : "bg-surface-2",
                        )}
                        style={{ height: `${heightPercent}%` }}
                      />
                    </div>
                    <span
                      className={cn(
                        "text-[0.66rem] font-bold uppercase tracking-[0.06em]",
                        day.isToday ? "text-accent" : "text-muted",
                      )}
                    >
                      {day.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        <section
          aria-labelledby="decks-heading"
          className="rounded-3xl border border-line bg-bg/45 p-5 sm:p-6"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <h4
                id="decks-heading"
                className="font-display text-base font-semibold tracking-[-0.02em] text-ink"
              >
                Колоды
              </h4>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">
                Выберите тему по настроению или начните с общего подхода.
              </p>
            </div>
            <span className="hidden shrink-0 rounded-full border border-line px-3 py-1.5 text-[0.68rem] font-bold uppercase tracking-[0.1em] text-muted sm:inline-flex">
              {DECKS.length} тем · {CARDS.length} слов
            </span>
          </div>

          <div className="mt-4 flex flex-col">
            {dashboard.decks.map((item, index) => {
              const tone = DECK_TONE_CLASSES[item.deck.tone];
              const isDisabled = item.available === 0;
              const progressPercent =
                item.total > 0
                  ? Math.min(100, Math.round((item.learned / item.total) * 100))
                  : 0;

              return (
                <div
                  key={item.deck.id}
                  className="flex flex-col gap-3 border-t border-line/70 py-4 first:border-t-0 first:pt-1 last:pb-0 sm:flex-row sm:items-center sm:gap-4"
                >
                  <div
                    className={cn(
                      "hidden h-11 w-11 shrink-0 items-center justify-center rounded-2xl font-display text-xs font-semibold sm:flex",
                      tone.chip,
                    )}
                  >
                    {String(index + 1).padStart(2, "0")}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                      <h5 className="text-[0.95rem] font-bold leading-snug text-ink">
                        {item.deck.title}
                      </h5>
                      <span className="shrink-0 text-[0.7rem] font-semibold tabular-nums text-muted">
                        {item.learned} / {item.total} слов
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs leading-relaxed text-muted">
                      {item.deck.description}
                    </p>
                    <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-surface-2">
                      <div
                        className={cn(
                          "h-full rounded-full transition-[width] duration-700",
                          tone.bar,
                        )}
                        style={{ width: `${progressPercent}%` }}
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => trainer.start(item.deck.id)}
                    disabled={isDisabled}
                    aria-label={
                      isDisabled
                        ? `Колода «${item.deck.title}»: всё повторено`
                        : `Тренировать колоду «${item.deck.title}»`
                    }
                    className={cn(
                      "inline-flex h-10 shrink-0 items-center justify-center gap-1.5 self-stretch rounded-full border px-4 text-xs font-bold transition-all sm:self-auto",
                      isDisabled
                        ? "cursor-not-allowed border-line text-muted opacity-70"
                        : "border-line-strong text-ink hover:border-ink hover:bg-ink hover:text-bg",
                    )}
                  >
                    {isDisabled ? (
                      "Повторено"
                    ) : (
                      <>
                        <PlayIcon className="h-3 w-3" />
                        Тренировать
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>

          <p className="mt-5 flex items-start gap-2 border-t border-line pt-4 text-xs leading-relaxed text-muted">
            <CheckIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-good" />
            Прогресс сохраняется в этом браузере. Регистрация не нужна.
          </p>
        </section>
      </div>
    </div>
  );
}
