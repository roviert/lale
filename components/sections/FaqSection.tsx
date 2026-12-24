import { PlusIcon } from "@/components/ui/Icons";
import { FAQ_ITEMS } from "@/data/faq";
import Link from "next/link";

export function FaqSection() {
  return (
    <section
      id="faq"
      className="relative scroll-mt-20 border-y border-line bg-surface/45 py-20 sm:py-24 lg:py-28"
    >
      <div className="container-page">
        <div className="grid gap-10 lg:grid-cols-[0.78fr_1.22fr] lg:gap-16">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-accent">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" />
              Вопросы
            </p>
            <h2 className="mt-4 text-balance font-display text-[1.8rem] font-semibold leading-[1.12] tracking-[-0.04em] text-ink sm:text-[2.5rem]">
              Частые вопросы
            </h2>
            <p className="mt-5 max-w-sm text-pretty text-[0.95rem] leading-relaxed text-muted">
              Коротко о том, как устроены занятия, и где хранятся ваши данные.
              Если ответа нет — напишите нам, разберёмся вместе.
            </p>
            <Link
              href="#contact"
              className="mt-6 inline-flex items-center gap-2 rounded-full text-sm font-bold text-ink underline decoration-accent decoration-2 underline-offset-[6px] transition-colors hover:text-accent"
            >
              Задать свой вопрос
            </Link>
          </div>

          <div className="rounded-[1.75rem] border border-line bg-bg/55 px-5 sm:px-8">
            {FAQ_ITEMS.map((item, index) => (
              <details
                key={item.question}
                open={index === 0}
                className="group border-b border-line py-5 last:border-b-0 sm:py-6"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-5 rounded-lg text-left text-[0.98rem] font-bold leading-snug text-ink marker:hidden sm:text-[1.05rem]">
                  <span>{item.question}</span>
                  <span
                    aria-hidden="true"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line bg-surface text-ink-soft transition-all duration-300 group-open:rotate-45 group-open:border-accent group-open:bg-accent group-open:text-on-accent"
                  >
                    <PlusIcon className="h-4 w-4" />
                  </span>
                </summary>
                <p className="mt-3.5 max-w-2xl pr-8 text-sm leading-relaxed text-muted sm:text-[0.93rem]">
                  {item.answer}
                </p>
              </details>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
