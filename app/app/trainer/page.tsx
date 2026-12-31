import type { Metadata } from "next";
import Link from "next/link";

import { Trainer } from "@/components/trainer/Trainer";
import { ArrowRightIcon } from "@/components/ui/Icons";
import { DECKS } from "@/data/cards";
import { requirePlatformPage } from "@/lib/platform-guard";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Тренажёр карточек",
};

export default async function AppTrainerPage({
  searchParams,
}: {
  searchParams: Promise<{ deck?: string | string[] }>;
}) {
  const query = await searchParams;
  const rawDeck = Array.isArray(query.deck) ? query.deck[0] : query.deck;
  const initialDeckId =
    rawDeck && DECKS.some((deck) => deck.id === rawDeck) ? rawDeck : null;

  await requirePlatformPage({
    next: initialDeckId
      ? `/app/trainer?deck=${encodeURIComponent(initialDeckId)}`
      : "/app/trainer",
  });

  return (
    <div className="space-y-6" data-testid="trainer-page">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent">
            Интервальное повторение
          </p>
          <h1 className="mt-2 font-display text-2xl font-semibold tracking-[-0.035em] text-ink sm:text-4xl">
            Тренажёр карточек
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
            Каждая оценка карточки приносит от 2 до 6 XP, а первое изучение слова — ещё +15 XP. Прогресс автоматически сохраняется в вашем аккаунте.
          </p>
        </div>
        <Link
          href="/app/words"
          className="inline-flex h-11 w-fit items-center justify-center gap-2 rounded-full border border-line-strong bg-surface px-5 text-xs font-bold text-ink transition-colors hover:bg-surface-2"
        >
          Все колоды и списки слов
          <ArrowRightIcon className="h-3.5 w-3.5" />
        </Link>
      </header>

      <Trainer
        key={initialDeckId ?? "all"}
        syncToAccount
        initialDeckId={initialDeckId}
      />
    </div>
  );
}
