"use client";

import type { TrainerController } from "@/components/trainer/useTrainer";
import {
  ClockIcon,
  RotateCcwIcon,
  SparkleIcon,
} from "@/components/ui/Icons";
import { cn } from "@/lib/cn";
import { formatDuration, formatNextDue } from "@/lib/format";

const STAT_TONES = {
  good: "text-good",
  warn: "text-warn",
  accent: "text-accent",
} as const;

interface SummaryStatProps {
  value: number;
  label: string;
  tone: keyof typeof STAT_TONES;
}

function SummaryStat({ value, label, tone }: SummaryStatProps) {
  return (
    <div className="rounded-2xl border border-line bg-bg/45 px-2 py-4 sm:px-4 sm:py-5">
      <p
        className={cn(
          "font-display text-2xl font-semibold leading-none tracking-[-0.04em] sm:text-[2rem]",
          STAT_TONES[tone],
        )}
      >
        {value}
      </p>
      <p className="mt-2 text-[0.68rem] font-semibold leading-snug text-muted sm:text-xs">
        {label}
      </p>
    </div>
  );
}

export function TrainerSummary({
  trainer,
  canRepeat,
}: {
  trainer: TrainerController;
  canRepeat: boolean;
}) {
  const { summary } = trainer;

  if (!summary) {
    return null;
  }

  const heading =
    summary.firstKnow === summary.total
      ? "Всё вспомнили сами!"
      : summary.firstKnow >= summary.total / 2
        ? "Отличный подход!"
        : "Слова уже начали запоминаться";

  const detail =
    summary.total === 1
      ? "Одно слово — и оно уже в работе."
      : `С первого раза вспомнили ${summary.firstKnow} из ${summary.total} ${summary.total === 1 ? "слова" : "слов"}.`;

  return (
    <div
      className="mx-auto flex max-w-2xl flex-col items-center px-5 py-10 text-center sm:px-8 sm:py-14"
      data-testid="trainer-summary"
    >
      <div className="relative flex h-20 w-20 items-center justify-center rounded-full bg-good/10 text-good">
        <span
          aria-hidden="true"
          className="absolute inset-0 rounded-full border border-good/25"
        />
        <SparkleIcon className="h-8 w-8" />
      </div>

      <p className="mt-6 font-display text-[0.68rem] font-semibold uppercase tracking-[0.2em] text-accent">
        Подход завершён
      </p>
      <h3 className="mt-3 text-balance font-display text-[1.75rem] font-semibold leading-[1.15] tracking-[-0.04em] text-ink sm:text-4xl">
        {heading}
      </h3>
      <p className="mt-4 max-w-lg text-pretty text-sm leading-relaxed text-muted sm:text-base">
        {detail} Алгоритм уже построил расписание следующих повторений — чем
        увереннее ответы, тем реже карточка будет возвращаться.
      </p>

      <div className="mt-8 grid w-full grid-cols-3 gap-2.5 sm:gap-4">
        <SummaryStat
          value={summary.firstKnow}
          label="с первого раза"
          tone="good"
        />
        <SummaryStat value={summary.firstHard} label="трудно" tone="warn" />
        <SummaryStat value={summary.firstAgain} label="ещё раз" tone="accent" />
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs font-semibold leading-relaxed text-muted">
        <span className="inline-flex items-center gap-1.5">
          <ClockIcon className="h-4 w-4" />
          {formatDuration(summary.durationSec)}
        </span>
        {summary.nextDueAt !== null ? (
          <span>
            Следующее повторение —{" "}
            {formatNextDue(summary.nextDueAt, trainer.now)}
          </span>
        ) : null}
      </div>

      {summary.mode === "practice" ? (
        <p className="mt-3 text-xs leading-relaxed text-muted">
          Это была тренировка вне расписания — прогресс всё равно сохранён.
        </p>
      ) : null}

      <div className="mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
        {canRepeat ? (
          <button
            type="button"
            onClick={() => trainer.start(summary.deckId ?? undefined)}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-ink px-6 text-sm font-bold text-bg transition-transform hover:-translate-y-0.5"
          >
            <RotateCcwIcon className="h-4 w-4" />
            Ещё подход
          </button>
        ) : null}
        <button
          type="button"
          onClick={trainer.goToDashboard}
          data-testid="back-to-dashboard"
          className="inline-flex h-12 items-center justify-center rounded-full border border-line-strong bg-bg/40 px-6 text-sm font-bold text-ink transition-colors hover:border-ink hover:bg-surface"
        >
          К обзору
        </button>
      </div>
    </div>
  );
}
