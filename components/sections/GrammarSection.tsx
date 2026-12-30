import { GrammarExplorer } from "@/components/grammar/GrammarExplorer";

export function GrammarSection() {
  return (
    <section
      id="grammar"
      className="relative scroll-mt-20 overflow-hidden bg-surface/35 py-20 sm:py-24 lg:py-28"
      aria-labelledby="grammar-heading"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 top-24 h-80 w-80 rounded-full bg-deck-amber/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 bottom-24 h-72 w-72 rounded-full bg-deck-teal/10 blur-3xl"
      />

      <div className="container-page relative">
        <div className="mb-9 flex flex-col gap-5 sm:mb-11 lg:flex-row lg:items-end lg:justify-between lg:gap-12">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-accent">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" />
              Грамматика
            </p>
            <h2
              id="grammar-heading"
              className="mt-4 text-balance font-display text-[1.8rem] font-semibold leading-[1.12] tracking-[-0.04em] text-ink sm:text-[2.5rem] lg:text-[2.9rem]"
            >
              Времена и склонения — только турецкие формы
            </h2>
          </div>
          <p className="max-w-md text-pretty text-[0.95rem] leading-relaxed text-muted lg:pb-1.5 lg:text-base">
            Как устроены «я сделал, я делаю, я буду делать» и куда ставятся
            окончания в падежах. Смотрите на таблицу и сразу слушайте каждую
            форму.
          </p>
        </div>

        <GrammarExplorer />
      </div>
    </section>
  );
}
