import { VocabExplorer } from "@/components/vocab/VocabExplorer";

export function VocabSection() {
  return (
    <section
      id="vocab"
      className="relative scroll-mt-20 overflow-hidden py-20 sm:py-24 lg:py-28"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 top-24 h-72 w-72 rounded-full bg-deck-teal/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 bottom-16 h-80 w-80 rounded-full bg-accent/10 blur-3xl"
      />

      <div className="container-page relative">
        <div className="mb-9 flex flex-col gap-5 sm:mb-11 lg:flex-row lg:items-end lg:justify-between lg:gap-12">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-accent">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" />
              Частотный словарь
            </p>
            <h2 className="mt-4 text-balance font-display text-[1.8rem] font-semibold leading-[1.12] tracking-[-0.04em] text-ink sm:text-[2.5rem] lg:text-[2.9rem]">
              5000 слов, которые вокруг вас
            </h2>
          </div>
          <p className="max-w-md text-pretty text-[0.95rem] leading-relaxed text-muted lg:pb-1.5 lg:text-base">
            5000 самых частых турецких лемм из открытого корпуса Shiberu 2026:
            от «ve» и «olmak» до редких слов уровня Топ-3000 и выше. Они
            покрывают больше 80% словоупотреблений — начните с первых 500,
            и знакомых слов в тексте станет заметно больше.
          </p>
        </div>

        <VocabExplorer />

        <p className="mt-5 text-xs leading-relaxed text-muted">
          Источник:{" "}
          <a
            href="https://www.shiberu.app/turkish-frequency-list"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-ink-soft underline decoration-line-strong underline-offset-2 transition-colors hover:text-accent"
          >
            Shiberu Turkish Word Frequency List 2026
          </a>{" "}
          (80 000 лемм, лицензия CC BY-SA 4.0) и открытые словари FreeDict и
          Wiktionary (CC BY-SA 4.0). Для словаря отобраны 5000 лемм, исключены
          имена собственные и дубли; переводы и категории добавлены проектом,
          примеры и записанная озвучка есть у первых 500 слов.
        </p>
      </div>
    </section>
  );
}
