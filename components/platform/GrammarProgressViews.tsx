"use client";

import Link from "next/link";

import { useAccount } from "@/components/platform/account-context";
import {
  ArrowRightIcon,
  CheckIcon,
  SparkleIcon,
} from "@/components/ui/Icons";
import {
  GRAMMAR_TOPIC_BY_ID,
  GRAMMAR_TOPICS,
  type GrammarTopicId,
} from "@/lib/grammarTopics";
import { formatRuDate } from "@/lib/subscription";
import { XP_GRAMMAR_TOPIC } from "@/lib/xp";

export function GrammarTopicStatusPanel({
  topicId,
  compact = false,
}: {
  topicId: GrammarTopicId;
  /** Узкая колонка в сетке обзора: всегда вертикальная раскладка. */
  compact?: boolean;
}) {
  const { bundle, hydrated, markGrammarTopic } = useAccount();
  const meta = GRAMMAR_TOPIC_BY_ID.get(topicId);
  const completedAt = bundle.grammar.completed[topicId];
  const isDone = completedAt !== undefined;

  return (
    <div
      className={`flex flex-col gap-4 rounded-2xl border p-4 ${
        compact ? "" : "justify-between sm:flex-row sm:items-center sm:p-5"
      } ${isDone ? "border-good/30 bg-surface" : "border-line bg-surface"}`}
      data-testid={`grammar-status-${topicId}`}
      data-completed={isDone ? "true" : "false"}
    >
      <div className="flex items-start gap-3">
        <span
          className={`mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
            isDone ? "bg-accent-soft text-good" : "bg-accent-soft text-accent"
          }`}
        >
          {isDone ? (
            <CheckIcon className="h-5 w-5" />
          ) : (
            <SparkleIcon className="h-5 w-5" />
          )}
        </span>
        <div>
          <p className="text-sm font-bold text-ink">
            {isDone
              ? `Тема изучена · +${XP_GRAMMAR_TOPIC} XP в аккаунте`
              : `Изучили таблицы? Получите +${XP_GRAMMAR_TOPIC} XP`}
          </p>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            {isDone
              ? `Отмечено ${formatRuDate(completedAt)}. Бонус сохранён в вашем профиле навсегда.`
              : `Отметьте тему «${meta?.shortTitle ?? topicId}» изученной, когда разберёте формы и прослушаете примеры.`}
          </p>
        </div>
      </div>

      {isDone ? (
        <span
          className={`inline-flex h-11 items-center justify-center gap-1.5 rounded-full bg-surface-2 px-4 text-xs font-bold text-good ${
            compact ? "w-full" : "shrink-0"
          }`}
        >
          <CheckIcon className="h-4 w-4" />
          Изучено
        </span>
      ) : (
        <button
          type="button"
          disabled={!hydrated}
          onClick={() => markGrammarTopic(topicId)}
          data-testid={`grammar-complete-${topicId}`}
          className={`inline-flex h-11 items-center justify-center gap-2 rounded-full bg-accent px-5 text-xs font-extrabold text-on-accent shadow-soft transition-colors hover:bg-accent-strong disabled:opacity-50 ${
            compact ? "w-full" : "shrink-0"
          }`}
        >
          <SparkleIcon className="h-3.5 w-3.5" />
          Тема изучена · +{XP_GRAMMAR_TOPIC} XP
        </button>
      )}
    </div>
  );
}

export function GrammarOverviewView() {
  const { bundle } = useAccount();

  return (
    <div
      className="grid grid-cols-1 gap-5 md:grid-cols-3"
      data-testid="grammar-overview"
    >
      {GRAMMAR_TOPICS.map((topic) => {
        const completedAt = bundle.grammar.completed[topic.id];
        const isDone = completedAt !== undefined;

        return (
          <article
            key={topic.id}
            className="flex min-w-0 flex-col justify-between rounded-[1.75rem] border border-line bg-surface p-6 shadow-soft"
            data-testid={`grammar-card-${topic.id}`}
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                    isDone
                      ? "bg-surface-2 text-good"
                      : "bg-accent-soft text-accent"
                  }`}
                >
                  {isDone ? <CheckIcon className="h-3.5 w-3.5" /> : null}
                  {isDone ? "Изучено" : `+${XP_GRAMMAR_TOPIC} XP за тему`}
                </span>
              </div>

              <h2 className="mt-5 font-display text-lg font-semibold leading-snug tracking-[-0.025em] text-ink">
                {topic.title}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-muted">
                {topic.description}
              </p>
              <p className="mt-4 rounded-xl bg-bg/70 px-3.5 py-2.5 text-xs font-semibold text-ink-soft">
                {topic.formsCountLabel}
              </p>
            </div>

            <div className="mt-6 flex flex-col gap-2.5">
              <Link
                href={`/app/grammar/${topic.slug}`}
                data-testid={`grammar-open-${topic.id}`}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-ink px-5 text-xs font-bold text-bg transition-opacity hover:opacity-90"
              >
                {isDone ? "Повторить тему" : "Открыть тему"}
                <ArrowRightIcon className="h-3.5 w-3.5" />
              </Link>
              <GrammarTopicStatusPanel topicId={topic.id} compact />
            </div>
          </article>
        );
      })}
    </div>
  );
}
