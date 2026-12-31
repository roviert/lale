"use client";

import { useMemo } from "react";

import { TrainerDashboard } from "@/components/trainer/TrainerDashboard";
import { TrainerSession } from "@/components/trainer/TrainerSession";
import { TrainerSummary } from "@/components/trainer/TrainerSummary";
import { useTrainer } from "@/components/trainer/useTrainer";
import { CARDS, CARDS_BY_DECK } from "@/data/cards";
import { countAvailable } from "@/lib/srs";

function TrainerSkeleton() {
  return (
    <div
      className="p-5 sm:p-8 lg:p-10"
      role="status"
      aria-live="polite"
      aria-busy="true"
      data-testid="trainer-loading"
    >
      <span className="sr-only">Загружаем тренажёр…</span>

      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="w-full max-w-md">
          <div className="h-3 w-24 animate-pulse rounded-full bg-surface-2" />
          <div className="mt-4 h-8 w-56 animate-pulse rounded-xl bg-surface-2" />
          <div className="mt-4 h-4 w-full animate-pulse rounded-full bg-surface-2" />
          <div className="mt-2 h-4 w-3/4 animate-pulse rounded-full bg-surface-2" />
        </div>
        <div className="h-[4.4rem] w-full animate-pulse rounded-[1.4rem] bg-surface-2 sm:w-72" />
      </div>

      <div className="mt-7 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[0, 1, 2, 3].map((item) => (
          <div
            key={item}
            className="h-[7.6rem] animate-pulse rounded-3xl border border-line bg-bg/40"
          />
        ))}
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,0.82fr)_minmax(0,1.18fr)]">
        <div className="flex flex-col gap-5">
          <div className="h-56 animate-pulse rounded-3xl border border-line bg-bg/40" />
          <div className="h-56 flex-1 animate-pulse rounded-3xl border border-line bg-bg/40" />
        </div>
        <div className="min-h-[26rem] animate-pulse rounded-3xl border border-line bg-bg/40" />
      </div>
    </div>
  );
}

export interface TrainerProps {
  syncToAccount?: boolean;
  initialDeckId?: string | null;
}

export function Trainer({ syncToAccount, initialDeckId }: TrainerProps = {}) {
  const trainer = useTrainer({ syncToAccount, initialDeckId });

  // После завершения подхода можно сразу начать следующий:
  // для колоды — если в ней остались доступные карточки,
  // для смешанной тренировки — если остались хоть какие-то карточки.
  const canRepeat = useMemo(() => {
    if (!trainer.summary) {
      return false;
    }

    if (trainer.summary.deckId) {
      const deckCards = CARDS_BY_DECK.get(trainer.summary.deckId) ?? [];
      return (
        countAvailable(deckCards, trainer.state.progress, {
          now: trainer.now,
        }) > 0
      );
    }

    return (
      countAvailable(CARDS, trainer.state.progress, {
        now: trainer.now,
        includeNotDue: true,
      }) > 0
    );
  }, [trainer.summary, trainer.state.progress, trainer.now]);

  return (
    <div className="relative overflow-hidden rounded-[2rem] border border-line bg-surface shadow-card">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-1.5"
        style={{
          background:
            "linear-gradient(90deg, var(--accent) 0%, #e8b34a 50%, var(--deck-teal) 100%)",
        }}
      />

      {trainer.view === "loading" ? <TrainerSkeleton /> : null}
      {trainer.view === "dashboard" ? (
        <TrainerDashboard trainer={trainer} />
      ) : null}
      {trainer.view === "session" ? <TrainerSession trainer={trainer} /> : null}
      {trainer.view === "summary" ? (
        <TrainerSummary trainer={trainer} canRepeat={canRepeat} />
      ) : null}
    </div>
  );
}
