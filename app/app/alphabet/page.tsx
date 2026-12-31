import type { Metadata } from "next";

import { AlphabetExplorer } from "@/components/alphabet/AlphabetExplorer";
import { ALPHABET_NOTES } from "@/data/alphabet";
import { requirePlatformPage } from "@/lib/platform-guard";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Турецкая азбука — 29 букв",
};

export default async function AppAlphabetPage() {
  await requirePlatformPage({ next: "/app/alphabet" });

  return (
    <div className="space-y-8" data-testid="alphabet-page">
      <header>
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent">
          Азбука · 29 букв с озвучкой
        </p>
        <h1 className="mt-2 font-display text-2xl font-semibold tracking-[-0.035em] text-ink sm:text-4xl">
          Турецкая азбука
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted sm:text-base">
          Турецкий — латиница, но с сюрпризами: C читается как «дж», Ş — как «ш», а İ/i и I/ı — разные буквы. Выберите букву, послушайте название и пример.
        </p>
      </header>

      <AlphabetExplorer />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {ALPHABET_NOTES.map((note, index) => (
          <article
            key={note.title}
            className="rounded-2xl border border-line bg-surface p-5"
          >
            <span className="font-display text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-accent">
              {String(index + 1).padStart(2, "0")}
            </span>
            <h2 className="mt-2 text-sm font-bold text-ink">{note.title}</h2>
            <p className="mt-2 text-xs leading-relaxed text-muted">{note.text}</p>
          </article>
        ))}
      </div>
    </div>
  );
}
