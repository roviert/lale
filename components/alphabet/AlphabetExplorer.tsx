"use client";

import { useCallback, useRef, useState } from "react";

import { useAudio } from "@/components/audio/audio-context";
import { SpeakButton } from "@/components/audio/SpeakButton";
import { ArrowLeftIcon, ArrowRightIcon } from "@/components/ui/Icons";
import {
  ALPHABET_BY_ID,
  ALPHABET_KIND_META,
  ALPHABET_LETTERS,
  ALPHABET_TOTAL,
} from "@/data/alphabet";
import { alphabetExampleAudioSrc, alphabetLetterAudioSrc } from "@/lib/audio";
import { cn } from "@/lib/cn";

const FIRST_LETTER = ALPHABET_LETTERS[0];

export function AlphabetExplorer() {
  const { stop } = useAudio();
  const [selectedId, setSelectedId] = useState<string>(FIRST_LETTER.id);
  const detailRef = useRef<HTMLDivElement | null>(null);

  const selected = ALPHABET_BY_ID.get(selectedId) ?? FIRST_LETTER;
  const selectedIndex = ALPHABET_LETTERS.findIndex(
    (letter) => letter.id === selected.id,
  );
  const previous =
    ALPHABET_LETTERS[
      (selectedIndex - 1 + ALPHABET_TOTAL) % ALPHABET_TOTAL
    ] ?? FIRST_LETTER;
  const next =
    ALPHABET_LETTERS[(selectedIndex + 1) % ALPHABET_TOTAL] ?? FIRST_LETTER;
  const kindMeta = ALPHABET_KIND_META[selected.kind];

  const selectLetter = useCallback(
    (letterId: string) => {
      stop();
      setSelectedId(letterId);

      if (typeof window === "undefined") {
        return;
      }
      if (!window.matchMedia("(max-width: 1023px)").matches) {
        return;
      }

      const detail = detailRef.current;

      if (!detail) {
        return;
      }

      const reduceMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;

      // На телефоне карточка буквы стоит над сеткой: мягко возвращаем её в вид.
      window.requestAnimationFrame(() => {
        detail.scrollIntoView({
          behavior: reduceMotion ? "auto" : "smooth",
          block: "nearest",
        });
      });
    },
    [stop],
  );

  return (
    <div
      className="mt-10 grid gap-5 sm:mt-12 lg:grid-cols-[1.04fr_0.96fr] lg:items-start lg:gap-6 xl:gap-8"
      data-testid="alphabet-explorer"
    >
      <div
        ref={detailRef}
        className="order-1 scroll-mt-24 lg:order-2 lg:sticky lg:top-24"
        data-testid="alphabet-detail"
        data-letter-id={selected.id}
      >
        <article className="relative overflow-hidden rounded-[1.75rem] border border-line-strong bg-surface p-5 shadow-soft sm:p-7">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 -top-20 h-48 w-48 rounded-full bg-accent/10 blur-3xl"
          />

          <div className="relative flex flex-wrap items-start gap-4">
            <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl border border-line bg-bg/60 sm:h-24 sm:w-24">
              <span
                className="font-display text-[2.25rem] font-semibold leading-none tracking-[-0.05em] text-ink sm:text-[2.8rem]"
                data-testid="alphabet-detail-letter"
              >
                {selected.upper}
                <span className="ml-1.5 text-ink/55">{selected.lower}</span>
              </span>
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
                <span
                  className={cn(
                    "inline-flex rounded-full px-2.5 py-1 text-[0.64rem] font-bold leading-none",
                    kindMeta.tone,
                  )}
                >
                  {kindMeta.label}
                </span>
                <span className="text-[0.64rem] font-bold uppercase tracking-[0.12em] text-muted">
                  Буква {selectedIndex + 1} из {ALPHABET_TOTAL}
                </span>
              </div>
              <p className="mt-2.5 text-[0.64rem] font-bold uppercase tracking-[0.14em] text-muted">
                Название по-турецки
              </p>
              <p className="mt-0.5 break-words font-display text-lg font-semibold leading-tight tracking-[-0.03em] text-ink">
                {selected.name}
              </p>
              <p className="mt-1 text-sm font-bold text-accent">
                Звук: {selected.soundRu}
              </p>
            </div>
          </div>

          <p className="relative mt-5 text-pretty text-[0.95rem] leading-relaxed text-ink-soft sm:text-base">
            {selected.description}
          </p>

          <div className="relative mt-5">
            <SpeakButton
              audioKey={`alphabet-letter-${selected.id}`}
              src={alphabetLetterAudioSrc(selected.id)}
              text={selected.speak}
              label={`букву ${selected.upper} ${selected.lower} («${selected.name}»)`}
              variant="pill"
              pillLabel="Послушать букву"
              testId="alphabet-letter-audio"
              className="w-full sm:w-auto"
            />
          </div>

          <div className="relative mt-4 rounded-2xl border border-line bg-bg/55 p-4 sm:p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-[0.64rem] font-bold uppercase tracking-[0.16em] text-accent">
                  Пример
                </p>
                <p className="mt-1.5 break-words font-display text-[1.4rem] font-semibold leading-tight tracking-[-0.03em] text-ink sm:text-[1.55rem]">
                  {selected.exampleTr}
                </p>
                <p className="mt-1 text-sm leading-relaxed text-muted">
                  {selected.exampleRu}
                </p>
              </div>
              <SpeakButton
                audioKey={`alphabet-example-${selected.id}`}
                src={alphabetExampleAudioSrc(selected.id)}
                text={selected.exampleTr}
                label={`пример «${selected.exampleTr}»`}
                testId="alphabet-example-audio"
              />
            </div>
          </div>

          <div className="relative mt-5 flex items-center justify-between gap-3 border-t border-line pt-4">
            <button
              type="button"
              onClick={() => selectLetter(previous.id)}
              aria-label={`Предыдущая буква: ${previous.upper} ${previous.lower}`}
              data-testid="alphabet-prev"
              className="inline-flex h-10 min-w-10 items-center justify-center gap-1.5 rounded-full border border-line bg-bg/60 px-3 text-xs font-bold text-ink-soft transition-colors hover:border-accent hover:bg-accent-soft hover:text-accent"
            >
              <ArrowLeftIcon className="h-4 w-4" />
              <span className="hidden sm:inline">
                {previous.upper} {previous.lower}
              </span>
            </button>
            <span className="hidden text-center text-xs font-semibold text-muted sm:block">
              Выберите букву в сетке
            </span>
            <button
              type="button"
              onClick={() => selectLetter(next.id)}
              aria-label={`Следующая буква: ${next.upper} ${next.lower}`}
              data-testid="alphabet-next"
              className="inline-flex h-10 min-w-10 items-center justify-center gap-1.5 rounded-full border border-line bg-bg/60 px-3 text-xs font-bold text-ink-soft transition-colors hover:border-accent hover:bg-accent-soft hover:text-accent"
            >
              <span className="hidden sm:inline">
                {next.upper} {next.lower}
              </span>
              <ArrowRightIcon className="h-4 w-4" />
            </button>
          </div>
        </article>
      </div>

      <div className="order-2 lg:order-1">
        <div className="rounded-[1.75rem] border border-line bg-surface/55 p-3 sm:p-4">
          <div className="mb-3 flex items-center justify-between gap-3 px-1">
            <p className="text-[0.66rem] font-bold uppercase tracking-[0.16em] text-muted">
              29 букв турецкого алфавита
            </p>
            <p className="hidden text-[0.66rem] font-semibold text-muted sm:block">
              Нажмите на букву
            </p>
          </div>

          <div
            role="group"
            aria-label="Буквы турецкого алфавита"
            className="grid grid-cols-5 gap-1.5 sm:gap-2 xl:grid-cols-6"
          >
            {ALPHABET_LETTERS.map((letter) => {
              const isSelected = letter.id === selected.id;

              return (
                <button
                  key={letter.id}
                  type="button"
                  onClick={() => selectLetter(letter.id)}
                  aria-pressed={isSelected}
                  aria-label={`Буква ${letter.upper} ${letter.lower}: звук ${letter.soundRu}`}
                  data-testid={`alphabet-tile-${letter.id}`}
                  data-letter-id={letter.id}
                  className={cn(
                    "flex min-h-[4.1rem] min-w-0 flex-col items-center justify-center rounded-2xl border px-1 py-2 transition-all active:scale-95 sm:min-h-[4.6rem]",
                    isSelected
                      ? "border-accent bg-accent text-on-accent shadow-soft"
                      : "border-line bg-bg/50 text-ink hover:-translate-y-0.5 hover:border-accent/50 hover:bg-accent-soft",
                  )}
                >
                  <span className="font-display text-[1.15rem] font-semibold leading-none tracking-[-0.04em] sm:text-[1.35rem]">
                    {letter.upper}
                    <span
                      className={cn(
                        "ml-1 text-[0.78em]",
                        isSelected ? "text-on-accent/65" : "text-muted",
                      )}
                    >
                      {letter.lower}
                    </span>
                  </span>
                  <span
                    className={cn(
                      "mt-1.5 max-w-full truncate text-[0.6rem] font-bold leading-none sm:text-[0.65rem]",
                      isSelected ? "text-on-accent/85" : "text-muted",
                    )}
                  >
                    {letter.soundRu}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
