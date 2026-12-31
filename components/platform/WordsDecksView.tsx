"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { SpeakButton } from "@/components/audio/SpeakButton";
import { useAccount } from "@/components/platform/account-context";
import {
  ArrowRightIcon,
  ChevronDownIcon,
  LayersIcon,
} from "@/components/ui/Icons";
import { CARDS_BY_DECK, DECKS } from "@/data/cards";
import { cardExampleAudioSrc, cardWordAudioSrc } from "@/lib/audio";
import { cn } from "@/lib/cn";
import { countAvailable, countLearned } from "@/lib/srs";

const TONE_BADGE: Record<string, string> = {
  coral: "bg-accent-soft text-accent",
  amber: "bg-surface-2 text-warn",
  teal: "bg-surface-2 text-deck-teal",
  plum: "bg-surface-2 text-deck-plum",
  sky: "bg-surface-2 text-deck-sky",
};

export function WordsDecksView() {
  const { bundle, hydrated } = useAccount();
  const [now, setNow] = useState(0);
  const [openDeckId, setOpenDeckId] = useState<string | null>(null);

  useEffect(() => {
    const timeoutId = setTimeout(() => setNow(Date.now()), 0);
    return () => clearTimeout(timeoutId);
  }, []);

  const learnedTotal = hydrated ? countLearned(bundle.trainer) : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-[1.75rem] border border-line bg-surface p-5 shadow-soft sm:flex-row sm:items-center sm:p-6">
        <div>
          <p className="text-sm font-bold text-ink" data-testid="words-learned-summary">
            Изучено карточек: {learnedTotal} из 84
          </p>
          <p className="mt-1 text-xs text-muted">
            Карточка считается изученной после первого успешного повторения. Все отметки хранятся в аккаунте.
          </p>
        </div>
        <Link
          href="/app/trainer"
          className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-accent px-6 text-sm font-extrabold text-on-accent shadow-soft transition-colors hover:bg-accent-strong"
          data-testid="words-start-mixed"
        >
          <LayersIcon className="h-4 w-4" />
          Смешанная тренировка
        </Link>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {DECKS.map((deck) => {
          const cards = CARDS_BY_DECK.get(deck.id) ?? [];
          const learned = hydrated ? countLearned(bundle.trainer, cards) : 0;
          const available =
            hydrated && now > 0
              ? countAvailable(cards, bundle.trainer.progress, { now })
              : cards.length;
          const percent =
            cards.length > 0 ? Math.round((learned / cards.length) * 100) : 0;
          const isOpen = openDeckId === deck.id;
          const listId = `deck-words-${deck.id}`;

          return (
            <article
              key={deck.id}
              className="flex flex-col justify-between rounded-[1.75rem] border border-line bg-surface p-5 shadow-soft sm:p-6"
              data-testid={`deck-card-${deck.id}`}
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <span
                    className={cn(
                      "inline-flex items-center rounded-full px-3 py-1 text-xs font-bold",
                      TONE_BADGE[deck.tone] ?? "bg-surface-2 text-ink",
                    )}
                  >
                    {cards.length} слов
                  </span>
                  <span className="text-xs font-bold text-muted tabular-nums">
                    Выучено {learned} / {cards.length}
                  </span>
                </div>

                <h2 className="mt-4 font-display text-lg font-semibold tracking-[-0.025em] text-ink sm:text-xl">
                  {deck.title}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-muted">
                  {deck.description}
                </p>

                <div className="mt-4 h-2 overflow-hidden rounded-full bg-surface-2">
                  <div
                    className="h-full rounded-full bg-accent transition-all"
                    style={{ width: `${percent}%` }}
                  />
                </div>
                <p className="mt-2 text-xs text-muted">
                  {available > 0
                    ? `Доступно для повторения сейчас: ${available}`
                    : "Все карточки колоды на сегодня повторены"}
                </p>

                <div className="mt-5 flex flex-wrap items-center gap-2.5">
                  <Link
                    href={`/app/trainer?deck=${deck.id}`}
                    data-testid={`deck-train-${deck.id}`}
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-ink px-5 text-xs font-bold text-bg transition-opacity hover:opacity-90"
                  >
                    Учить колоду
                    <ArrowRightIcon className="h-3.5 w-3.5" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => setOpenDeckId(isOpen ? null : deck.id)}
                    aria-expanded={isOpen}
                    aria-controls={listId}
                    data-testid={`deck-toggle-${deck.id}`}
                    className="inline-flex h-11 items-center justify-center gap-1.5 rounded-full border border-line px-4 text-xs font-bold text-ink transition-colors hover:bg-surface-2"
                  >
                    {isOpen ? "Скрыть слова" : "Список слов"}
                    <ChevronDownIcon
                      className={cn(
                        "h-3.5 w-3.5 transition-transform",
                        isOpen ? "rotate-180" : "",
                      )}
                    />
                  </button>
                </div>
              </div>

              {isOpen ? (
                <ul
                  id={listId}
                  className="mt-5 divide-y divide-line rounded-2xl border border-line bg-bg/50"
                  data-testid={`deck-list-${deck.id}`}
                >
                  {cards.map((card) => (
                    <li
                      key={card.id}
                      className="flex items-start justify-between gap-3 px-3.5 py-3"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            lang="tr"
                            className="text-sm font-extrabold text-ink"
                          >
                            {card.turkish}
                          </span>
                          <span className="text-xs text-muted">— {card.russian}</span>
                        </div>
                        <p
                          lang="tr"
                          className="mt-1 break-words text-xs text-muted"
                        >
                          {card.example}
                        </p>
                        <p className="mt-0.5 text-[0.7rem] text-muted/80">
                          {card.exampleRu}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <SpeakButton
                          audioKey={`card-${card.id}`}
                          src={cardWordAudioSrc(card.id)}
                          text={card.turkish}
                          label={`слово «${card.turkish}»`}
                          size="sm"
                          testId="deck-word-audio"
                        />
                        <SpeakButton
                          audioKey={`card-example-${card.id}`}
                          src={cardExampleAudioSrc(card.id)}
                          text={card.example}
                          label={`пример «${card.example}»`}
                          size="sm"
                          testId="deck-example-audio"
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              ) : null}
            </article>
          );
        })}
      </div>
    </div>
  );
}
