import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { GrammarExplorer } from "@/components/grammar/GrammarExplorer";
import { GrammarTopicStatusPanel } from "@/components/platform/GrammarProgressViews";
import { ArrowLeftIcon, ArrowRightIcon } from "@/components/ui/Icons";
import {
  GRAMMAR_TOPIC_BY_ID,
  GRAMMAR_TOPIC_IDS,
  GRAMMAR_TOPICS,
  isGrammarTopicId,
} from "@/lib/grammarTopics";
import { requirePlatformPage } from "@/lib/platform-guard";

export const dynamic = "force-dynamic";

export function generateStaticParams() {
  return GRAMMAR_TOPIC_IDS.map((topic) => ({ topic }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ topic: string }>;
}): Promise<Metadata> {
  const { topic } = await params;
  const meta = isGrammarTopicId(topic)
    ? GRAMMAR_TOPIC_BY_ID.get(topic)
    : undefined;
  return {
    title: meta ? `Грамматика — ${meta.shortTitle}` : "Грамматика",
  };
}

export default async function AppGrammarTopicPage({
  params,
}: {
  params: Promise<{ topic: string }>;
}) {
  const { topic } = await params;
  if (!isGrammarTopicId(topic)) {
    notFound();
  }

  await requirePlatformPage({ next: `/app/grammar/${topic}` });

  const meta = GRAMMAR_TOPIC_BY_ID.get(topic);
  const index = GRAMMAR_TOPICS.findIndex((item) => item.id === topic);
  const prev = index > 0 ? GRAMMAR_TOPICS[index - 1] : undefined;
  const next =
    index >= 0 && index < GRAMMAR_TOPICS.length - 1
      ? GRAMMAR_TOPICS[index + 1]
      : undefined;

  return (
    <div className="space-y-6" data-testid={`grammar-topic-page-${topic}`}>
      <div>
        <Link
          href="/app/grammar"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-muted transition-colors hover:text-accent"
        >
          <ArrowLeftIcon className="h-3.5 w-3.5" />
          Все темы грамматики
        </Link>
        <p className="mt-4 text-xs font-bold uppercase tracking-[0.18em] text-accent">
          Грамматика · Тема {index + 1} из 3
        </p>
        <h1 className="mt-2 font-display text-2xl font-semibold tracking-[-0.035em] text-ink sm:text-4xl">
          {meta?.title ?? "Грамматика"}
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted sm:text-base">
          {meta?.description}
        </p>
      </div>

      <GrammarTopicStatusPanel topicId={topic} />

      <div className="rounded-[2rem] border border-line bg-surface/60 p-4 sm:p-6">
        <GrammarExplorer section={topic} />
      </div>

      <nav
        aria-label="Другие темы грамматики"
        className="flex flex-col justify-between gap-3 sm:flex-row"
      >
        {prev ? (
          <Link
            href={`/app/grammar/${prev.slug}`}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-line bg-surface px-5 text-xs font-bold text-ink transition-colors hover:bg-surface-2"
          >
            <ArrowLeftIcon className="h-3.5 w-3.5" />
            {prev.shortTitle}
          </Link>
        ) : (
          <span />
        )}
        {next ? (
          <Link
            href={`/app/grammar/${next.slug}`}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-ink px-5 text-xs font-bold text-bg transition-opacity hover:opacity-90"
          >
            Следующая тема: {next.shortTitle}
            <ArrowRightIcon className="h-3.5 w-3.5" />
          </Link>
        ) : (
          <Link
            href="/app/trainer"
            className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-ink px-5 text-xs font-bold text-bg transition-opacity hover:opacity-90"
          >
            Закрепить в тренажёре
            <ArrowRightIcon className="h-3.5 w-3.5" />
          </Link>
        )}
      </nav>
    </div>
  );
}
