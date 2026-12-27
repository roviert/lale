import { AlphabetExplorer } from "@/components/alphabet/AlphabetExplorer";
import { ALPHABET_NOTES } from "@/data/alphabet";

export function AlphabetSection() {
  return (
    <section
      id="alphabet"
      className="relative scroll-mt-20 overflow-hidden py-20 sm:py-24 lg:py-28"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 top-20 h-72 w-72 rounded-full bg-accent/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 bottom-24 h-80 w-80 rounded-full bg-deck-teal/10 blur-3xl"
      />

      <div className="container-page relative">
        <div className="mb-9 flex flex-col gap-5 sm:mb-11 lg:flex-row lg:items-end lg:justify-between lg:gap-12">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-accent">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" />
              Азбука
            </p>
            <h2 className="mt-4 text-balance font-display text-[1.8rem] font-semibold leading-[1.12] tracking-[-0.04em] text-ink sm:text-[2.5rem] lg:text-[2.9rem]">
              29 букв, которые читаются почти как пишутся
            </h2>
          </div>
          <p className="max-w-md text-pretty text-[0.95rem] leading-relaxed text-muted lg:pb-1.5 lg:text-base">
            Турецкий — латиница, но с сюрпризами: C читается как «дж», Ş — как
            «ш», а İ/i и I/ı — разные буквы. Выберите букву, послушайте
            название и пример.
          </p>
        </div>

        <AlphabetExplorer />

        <div className="mt-6 grid gap-3 sm:mt-8 sm:grid-cols-2 xl:grid-cols-4">
          {ALPHABET_NOTES.map((note, index) => (
            <article
              key={note.title}
              className="rounded-2xl border border-line bg-surface/60 p-5"
            >
              <span className="font-display text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-accent">
                {String(index + 1).padStart(2, "0")}
              </span>
              <h3 className="mt-2 font-display text-[1.02rem] font-semibold leading-snug tracking-[-0.025em] text-ink">
                {note.title}
              </h3>
              <p className="mt-2.5 text-[0.88rem] leading-relaxed text-muted">
                {note.text}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
