import type { Metadata } from "next";

import { GrammarOverviewView } from "@/components/platform/GrammarProgressViews";
import { requirePlatformPage } from "@/lib/platform-guard";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Грамматика турецкого",
};

export default async function AppGrammarPage() {
  await requirePlatformPage({ next: "/app/grammar" });

  return (
    <div className="space-y-6" data-testid="grammar-page">
      <header>
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent">
          Грамматика с озвучкой · 400 форм
        </p>
        <h1 className="mt-2 font-display text-2xl font-semibold tracking-[-0.035em] text-ink sm:text-4xl">
          Грамматика турецкого
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted sm:text-base">
          Три большие темы на отдельных страницах: времена глаголов, падежи существительных и склонение местоимений. Все формы и вопросы падежей озвучены — нажимайте на значок динамика. За каждую изученную тему начисляется +25 XP.
        </p>
      </header>

      <GrammarOverviewView />
    </div>
  );
}
