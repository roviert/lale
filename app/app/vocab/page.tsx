import type { Metadata } from "next";

import { VocabExplorer } from "@/components/vocab/VocabExplorer";
import { requirePlatformPage } from "@/lib/platform-guard";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Словарь 5000 слов",
};

export default async function AppVocabPage() {
  await requirePlatformPage({ next: "/app/vocab" });

  return (
    <div className="space-y-6" data-testid="vocab-page">
      <header>
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent">
          Частотный словарь · 5000 слов
        </p>
        <h1 className="mt-2 font-display text-2xl font-semibold tracking-[-0.035em] text-ink sm:text-4xl">
          Словарь 5000 слов
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted sm:text-base">
          5000 самых употребительных слов турецкого по уровням и категориям, с переводом и озвучкой. У первых 500 слов есть примеры и студийные записи, остальные озвучиваются синтезом речи в браузере. Отмечайте слова «Выучено» (+10 XP за каждое) или «Повторить» — отметки сохраняются в вашем аккаунте на всех устройствах.
        </p>
      </header>

      <VocabExplorer syncToAccount />
    </div>
  );
}
