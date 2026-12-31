import type { Metadata } from "next";

import { WordsDecksView } from "@/components/platform/WordsDecksView";
import { requirePlatformPage } from "@/lib/platform-guard";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Слова по колодам",
};

export default async function AppWordsPage() {
  await requirePlatformPage({ next: "/app/words" });

  return (
    <div className="space-y-6" data-testid="words-page">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent">
            Слова · 7 тематических колод
          </p>
          <h1 className="mt-2 font-display text-2xl font-semibold tracking-[-0.035em] text-ink sm:text-4xl">
            Слова и колоды
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
            84 отобранных слова и выражения в 7 темах. Прослушайте произношение, откройте список слов колоды или начните тренировку выбранной темы — результат сохранится в аккаунте.
          </p>
        </div>
      </header>

      <WordsDecksView />
    </div>
  );
}
