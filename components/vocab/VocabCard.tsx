"use client";

import { SpeakButton } from "@/components/audio/SpeakButton";
import { CheckIcon, RotateCcwIcon } from "@/components/ui/Icons";
import { cn } from "@/lib/cn";
import { vocabExampleAudioSrc, vocabWordAudioSrc } from "@/lib/audio";
import {
  VOCAB_CATEGORY_META,
  VOCAB_RECORDED_AUDIO_MAX_ID,
  type VocabStatus,
  type VocabWord,
} from "@/lib/vocab";

interface VocabCardProps {
  word: VocabWord;
  status: VocabStatus | null;
  onToggle: (id: number, target: VocabStatus) => void;
}

export function VocabCard({ word, status, onToggle }: VocabCardProps) {
  const category = VOCAB_CATEGORY_META[word.category];
  const isLearned = status === "learned";
  const isRepeat = status === "repeat";
  const hasExample = Boolean(word.example_tr && word.example_ru);
  const hasRecordedAudio = word.id <= VOCAB_RECORDED_AUDIO_MAX_ID;

  return (
    <article
      data-testid="vocab-card"
      data-word-id={word.id}
      data-tr={word.tr}
      data-status={status ?? "new"}
      className={cn(
        "animate-card-enter flex min-w-0 flex-col rounded-3xl border p-4 transition-colors sm:p-5",
        isLearned && "border-good/45 bg-good/[0.06]",
        isRepeat && "border-warn/45 bg-warn/[0.06]",
        !status && "border-line bg-bg/45 hover:border-line-strong",
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span
          className={cn(
            "inline-flex min-w-0 items-center rounded-full px-2.5 py-1 text-[0.64rem] font-bold leading-none",
            category.tone,
          )}
        >
          <span className="truncate">{category.singular}</span>
        </span>
        <span className="shrink-0 text-[0.66rem] font-bold tabular-nums tracking-[0.04em] text-muted">
          #{String(word.id).padStart(3, "0")}
        </span>
      </div>

      <div className="mt-3.5 flex items-start justify-between gap-2">
        <h3 className="min-w-0 break-words font-display text-[1.55rem] font-semibold leading-[1.1] tracking-[-0.04em] text-ink sm:text-[1.7rem]">
          {word.tr}
        </h3>
        <SpeakButton
          audioKey={`vocab-word-${word.id}`}
          src={hasRecordedAudio ? vocabWordAudioSrc(word.id) : undefined}
          text={word.tr}
          label={`слово «${word.tr}»`}
          testId="vocab-word-audio"
          size="sm"
        />
      </div>
      <p className="mt-1.5 break-words text-[0.95rem] font-bold leading-snug text-accent-strong">
        {word.ru}
      </p>

      {hasExample ? (
        <div
          className="mt-3.5 flex items-start justify-between gap-2 border-t border-dashed border-line-strong pt-3"
          data-testid="vocab-example"
        >
          <div className="min-w-0 flex-1">
            <p className="break-words text-[0.83rem] font-semibold leading-relaxed text-ink-soft">
              {word.example_tr}
            </p>
            <p className="mt-0.5 break-words text-xs leading-relaxed text-muted">
              {word.example_ru}
            </p>
          </div>
          <SpeakButton
            audioKey={`vocab-example-${word.id}`}
            src={hasRecordedAudio ? vocabExampleAudioSrc(word.id) : undefined}
            text={word.example_tr ?? ""}
            label={`пример «${word.example_tr ?? ""}»`}
            testId="vocab-example-audio"
            size="sm"
          />
        </div>
      ) : null}

      <div className="mt-auto grid grid-cols-2 gap-2 pt-4">
        <button
          type="button"
          onClick={() => onToggle(word.id, "learned")}
          aria-pressed={isLearned}
          aria-label={
            isLearned
              ? `Снять отметку «Выучено»: ${word.tr}`
              : `Выучено: ${word.tr}`
          }
          data-testid="vocab-learned"
          className={cn(
            "inline-flex h-9 min-w-0 items-center justify-center gap-1.5 rounded-full border px-2 text-xs font-bold transition-all active:scale-[0.98]",
            isLearned
              ? "border-good/50 bg-good/15 text-good"
              : "border-line bg-surface text-muted hover:border-good/50 hover:bg-good/[0.06] hover:text-good",
          )}
        >
          <CheckIcon className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">Выучено</span>
        </button>
        <button
          type="button"
          onClick={() => onToggle(word.id, "repeat")}
          aria-pressed={isRepeat}
          aria-label={
            isRepeat
              ? `Снять отметку «Повторить»: ${word.tr}`
              : `Повторить: ${word.tr}`
          }
          data-testid="vocab-repeat"
          className={cn(
            "inline-flex h-9 min-w-0 items-center justify-center gap-1.5 rounded-full border px-2 text-xs font-bold transition-all active:scale-[0.98]",
            isRepeat
              ? "border-warn/50 bg-warn/15 text-warn"
              : "border-line bg-surface text-muted hover:border-warn/50 hover:bg-warn/[0.06] hover:text-warn",
          )}
        >
          <RotateCcwIcon className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">Повторить</span>
        </button>
      </div>
    </article>
  );
}
