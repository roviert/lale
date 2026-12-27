"use client";

import { useEffect } from "react";

import { SpeakButton } from "@/components/audio/SpeakButton";
import { useAudio } from "@/components/audio/audio-context";
import { DECK_TONE_CLASSES } from "@/components/trainer/deckTones";
import type { TrainerController } from "@/components/trainer/useTrainer";
import { ArrowLeftIcon } from "@/components/ui/Icons";
import { CARD_BY_ID, DECK_BY_ID } from "@/data/cards";
import { cardExampleAudioSrc, cardWordAudioSrc } from "@/lib/audio";
import { cn } from "@/lib/cn";
import { formatIntervalShort } from "@/lib/format";
import {
  previewInterval,
  type Rating,
} from "@/lib/srs";

interface RatingButtonProps {
  tone: "again" | "hard" | "know";
  label: string;
  hint: string;
  interval: string;
  hotkey: string;
  onClick: () => void;
}

const RATING_TONE_CLASSES: Record<RatingButtonProps["tone"], string> = {
  again: "rating-again",
  hard: "rating-hard",
  know: "rating-know",
};

function RatingButton({
  tone,
  label,
  hint,
  interval,
  hotkey,
  onClick,
}: RatingButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex min-h-[5.4rem] flex-col items-center justify-center gap-1 rounded-2xl border px-1.5 py-3 text-center transition-all hover:-translate-y-0.5 active:translate-y-0 sm:min-h-[5.75rem] sm:px-3",
        RATING_TONE_CLASSES[tone],
      )}
    >
      <span className="flex items-center gap-1.5 text-sm font-extrabold leading-none sm:text-base">
        <kbd className="hidden h-5 w-5 items-center justify-center rounded-md border border-current/25 text-[0.65rem] font-bold opacity-70 sm:inline-flex">
          {hotkey}
        </kbd>
        {label}
      </span>
      <span className="text-[0.68rem] font-medium leading-tight opacity-85 sm:text-xs">
        {hint}
      </span>
      <span className="text-[0.64rem] font-bold uppercase tracking-[0.04em] leading-tight opacity-90 sm:text-[0.7rem]">
        через {interval}
      </span>
    </button>
  );
}

export function TrainerSession({
  trainer,
}: {
  trainer: TrainerController;
}) {
  const { session, revealed } = trainer;
  const cardId = session?.queue[0];
  const card = cardId ? CARD_BY_ID.get(cardId) : undefined;
  const deck = session?.deckId ? DECK_BY_ID.get(session.deckId) : undefined;
  const onReveal = trainer.reveal;
  const onRate = trainer.rate;
  const { stop: stopAudio } = useAudio();

  // На новую карточку и при выходе из подхода переносим звук с предыдущей.
  useEffect(() => {
    return () => stopAudio();
  }, [cardId, stopAudio]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent): void {
      if (
        !session ||
        event.repeat ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey
      ) {
        return;
      }

      const target = event.target;

      if (target instanceof HTMLElement) {
        if (
          target.isContentEditable ||
          ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)
        ) {
          return;
        }

        if (
          (event.code === "Space" || event.key === "Enter") &&
          target.closest("button, a, summary")
        ) {
          return;
        }
      }

      if (!revealed) {
        if (event.code === "Space" || event.key === "Enter") {
          event.preventDefault();
          onReveal();
        }
        return;
      }

      const keyToRating: Partial<Record<string, Rating>> = {
        "1": "again",
        "2": "hard",
        "3": "know",
      };
      const rating = keyToRating[event.key];

      if (rating) {
        event.preventDefault();
        onRate(rating);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [session, revealed, onReveal, onRate]);

  if (!session || !card) {
    return null;
  }

  const completed = Math.max(0, session.total - session.queue.length);
  const percent =
    session.total > 0 ? Math.round((completed / session.total) * 100) : 0;
  const sessionTitle = deck
    ? deck.title
    : session.mode === "practice"
      ? "Свободная практика"
      : "Смешанная тренировка";
  const chipClass = deck
    ? DECK_TONE_CLASSES[deck.tone].chip
    : "bg-accent-soft text-accent";
  const previousProgress = trainer.state.progress[card.id];
  const againInterval = formatIntervalShort(
    previewInterval(previousProgress, "again"),
  );
  const hardInterval = formatIntervalShort(
    previewInterval(previousProgress, "hard"),
  );
  const knowInterval = formatIntervalShort(
    previewInterval(previousProgress, "know"),
  );

  return (
    <div
      className="p-5 sm:p-8 lg:p-10"
      data-testid="trainer-session"
      data-card-id={card.id}
      data-revealed={revealed ? "true" : "false"}
    >
      <div className="mx-auto max-w-3xl">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={trainer.exitSession}
            className="inline-flex h-10 items-center gap-2 rounded-full px-3 text-sm font-semibold text-muted transition-colors hover:bg-bg/60 hover:text-ink"
          >
            <ArrowLeftIcon className="h-4 w-4" />
            К обзору
          </button>
          <span className="hidden max-w-[16rem] truncate text-[0.68rem] font-bold uppercase tracking-[0.16em] text-muted md:block">
            {sessionTitle}
          </span>
          <span
            className="rounded-full border border-line bg-bg/50 px-3 py-1.5 text-xs font-bold tabular-nums text-ink-soft"
            data-testid="session-progress"
          >
            {completed} / {session.total}
          </span>
        </div>

        <div
          className="mt-4 h-1.5 overflow-hidden rounded-full bg-surface-2"
          role="progressbar"
          aria-label="Пройдено карточек подхода"
          aria-valuemin={0}
          aria-valuemax={session.total}
          aria-valuenow={completed}
        >
          <div
            className="h-full rounded-full bg-accent transition-[width] duration-500 ease-out"
            style={{ width: `${percent}%` }}
          />
        </div>

        <p className="sr-only" aria-live="polite">
          {revealed
            ? `Перевод: ${card.russian}. Пример: ${card.example}. ${card.exampleRu}`
            : `Слово: ${card.turkish}. Вспомните перевод.`}
        </p>

        <article
          key={`${card.id}-${revealed ? "back" : "front"}`}
          className={cn(
            "animate-card-enter relative mt-6 flex min-h-[24rem] flex-col overflow-hidden rounded-[1.75rem] border p-5 sm:mt-8 sm:min-h-[26.5rem] sm:p-8",
            revealed
              ? "border-line-strong bg-bg/55"
              : "border-line bg-bg/45",
          )}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-accent/10 blur-3xl"
          />

          <div className="relative flex items-center justify-between gap-3">
            <span
              className={cn(
                "inline-flex max-w-[70%] items-center gap-2 truncate rounded-full px-3 py-1.5 text-[0.68rem] font-bold uppercase tracking-[0.08em]",
                chipClass,
              )}
            >
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-current" />
              <span className="truncate">{sessionTitle}</span>
            </span>
            <span className="shrink-0 text-[0.68rem] font-semibold uppercase tracking-[0.12em] text-muted">
              {revealed ? "Перевод" : "Вспомните перевод"}
            </span>
          </div>

          <div className="relative flex flex-1 flex-col items-center justify-center py-8 text-center sm:py-10">
            {revealed ? (
              <div className="animate-reveal-enter">
                <p className="text-[0.66rem] font-bold uppercase tracking-[0.18em] text-muted">
                  По-русски
                </p>
                <p className="mt-3.5 text-balance font-display text-[1.75rem] font-semibold leading-[1.2] tracking-[-0.035em] text-ink sm:text-[2.35rem]">
                  {card.russian}
                </p>
                <div className="mt-3 flex flex-wrap items-center justify-center gap-x-2 gap-y-1.5">
                  <p className="text-base font-bold leading-snug text-accent sm:text-lg">
                    {card.turkish}
                  </p>
                  <SpeakButton
                    audioKey={`card-word-${card.id}`}
                    src={cardWordAudioSrc(card.id)}
                    text={card.turkish}
                    label={`слово «${card.turkish}»`}
                    testId="trainer-word-audio"
                    size="sm"
                  />
                </div>
              </div>
            ) : (
              <>
                <p className="text-[0.66rem] font-bold uppercase tracking-[0.18em] text-muted">
                  По-турецки
                </p>
                <h3 className="mt-4 max-w-full break-words text-balance font-display text-[2rem] font-semibold leading-[1.15] tracking-[-0.04em] text-ink sm:text-5xl lg:text-[3.15rem]">
                  {card.turkish}
                </h3>
                <div className="mt-5 flex justify-center">
                  <SpeakButton
                    audioKey={`card-word-${card.id}`}
                    src={cardWordAudioSrc(card.id)}
                    text={card.turkish}
                    label={`слово «${card.turkish}»`}
                    variant="pill"
                    pillLabel="Послушать слово"
                    testId="trainer-word-audio"
                  />
                </div>
              </>
            )}
          </div>

          {revealed ? (
            <div className="animate-reveal-enter relative rounded-2xl border border-line bg-surface/85 p-4 sm:p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="text-[0.66rem] font-bold uppercase tracking-[0.16em] text-accent">
                    Пример
                  </p>
                  <p className="mt-2 break-words text-[0.95rem] font-bold leading-relaxed text-ink sm:text-base">
                    {card.example}
                  </p>
                  <p className="mt-1 break-words text-sm leading-relaxed text-muted">
                    {card.exampleRu}
                  </p>
                </div>
                <SpeakButton
                  audioKey={`card-example-${card.id}`}
                  src={cardExampleAudioSrc(card.id)}
                  text={card.example}
                  label={`пример «${card.example}»`}
                  testId="trainer-example-audio"
                  size="sm"
                />
              </div>
            </div>
          ) : (
            <p className="relative text-center text-sm leading-relaxed text-muted">
              Сначала честная попытка вспомнить — так слова запоминаются
              надёжнее.
            </p>
          )}
        </article>

        <div className="mt-4 sm:mt-5">
          {revealed ? (
            <>
              <div className="grid grid-cols-3 gap-2 sm:gap-3">
                <RatingButton
                  tone="again"
                  label="Ещё раз"
                  hint="Не вспомнил"
                  interval={againInterval}
                  hotkey="1"
                  onClick={() => trainer.rate("again")}
                />
                <RatingButton
                  tone="hard"
                  label="Трудно"
                  hint="Вспомнил с трудом"
                  interval={hardInterval}
                  hotkey="2"
                  onClick={() => trainer.rate("hard")}
                />
                <RatingButton
                  tone="know"
                  label="Знаю"
                  hint="Вспомнил сразу"
                  interval={knowInterval}
                  hotkey="3"
                  onClick={() => trainer.rate("know")}
                />
              </div>
              <p className="mt-3 text-center text-xs leading-relaxed text-muted">
                <span className="sm:hidden">
                  Оцените, насколько легко вспомнилось слово.
                </span>
                <span className="hidden sm:inline">
                  Клавиши 1, 2, 3 тоже работают. Следующее повторение
                  подберётся автоматически.
                </span>
              </p>
            </>
          ) : (
            <div className="flex flex-col items-center gap-3">
              <button
                type="button"
                onClick={trainer.reveal}
                data-testid="reveal-card"
                className="inline-flex h-14 w-full max-w-sm items-center justify-center gap-3 rounded-full bg-ink px-6 text-sm font-bold text-bg transition-transform hover:-translate-y-0.5"
              >
                Показать перевод
                <kbd className="hidden rounded-md border border-bg/25 bg-bg/10 px-2 py-0.5 font-sans text-[0.66rem] font-semibold text-bg/85 sm:inline">
                  Пробел
                </kbd>
              </button>
              <p className="text-center text-xs leading-relaxed text-muted">
                Одна карточка — около 15 секунд.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
