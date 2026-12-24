import {
  CompassIcon,
  EyeIcon,
  LayersIcon,
} from "@/components/ui/Icons";
import { cn } from "@/lib/cn";

const STEPS = [
  {
    number: "01",
    title: "Десять слов за подход",
    text: "Выбираете цель: 10, 20 или 30 карточек в день. Один подход занимает около трёх минут — его легко встроить даже в дорогу.",
    icon: LayersIcon,
    iconClass: "bg-accent-soft text-accent",
    visual: "cards" as const,
  },
  {
    number: "02",
    title: "Сначала вспомнить",
    text: "Видите слово на турецком и сами вызываете перевод в памяти. Только потом переворачиваете карточку — так связь закрепляется прочнее.",
    icon: EyeIcon,
    iconClass: "bg-deck-teal/10 text-deck-teal",
    visual: "recall" as const,
  },
  {
    number: "03",
    title: "Вернуться вовремя",
    text: "Знакомые слова возвращаются реже, забытые — раньше. Интервалы растут от одного дня до нескольких недель, а прогресс остаётся в браузере.",
    icon: CompassIcon,
    iconClass: "bg-deck-amber/10 text-deck-amber",
    visual: "intervals" as const,
  },
] as const;

function StepVisual({ visual }: { visual: (typeof STEPS)[number]["visual"] }) {
  if (visual === "cards") {
    return (
      <div className="flex items-center gap-3" aria-hidden="true">
        <div className="flex items-end gap-1">
          {Array.from({ length: 10 }, (_, index) => (
            <span
              key={index}
              className={cn(
                "w-2 rounded-full",
                index < 6 ? "h-5 bg-accent" : "h-3.5 bg-line-strong",
              )}
            />
          ))}
        </div>
        <span className="text-xs font-bold text-muted">≈ 3 минуты</span>
      </div>
    );
  }

  if (visual === "recall") {
    return (
      <div
        className="inline-flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-bold text-ink-soft"
        aria-hidden="true"
      >
        <span className="font-display text-[0.72rem] tracking-[-0.02em] text-ink">
          merhaba
        </span>
        <span className="text-accent">→</span>
        <span>вспомнили</span>
        <span className="text-accent">→</span>
        <span>проверили</span>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5" aria-hidden="true">
      {["1 день", "3 дня", "7 дней", "дальше"].map((label, index) => (
        <span key={label} className="inline-flex items-center gap-1.5">
          <span
            className={cn(
              "rounded-full px-2.5 py-1 text-[0.68rem] font-bold",
              index === 0
                ? "bg-accent-soft text-accent"
                : "bg-surface-2 text-ink-soft",
            )}
          >
            {label}
          </span>
          {index < 3 ? (
            <span className="text-xs text-muted" aria-hidden="true">
              ·
            </span>
          ) : null}
        </span>
      ))}
    </div>
  );
}

export function MethodSection() {
  return (
    <section
      id="method"
      className="relative scroll-mt-20 border-y border-line bg-surface/45 py-20 sm:py-24 lg:py-28"
    >
      <div className="container-page">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between lg:gap-12">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-accent">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" />
              Метод
            </p>
            <h2 className="mt-4 text-balance font-display text-[1.8rem] font-semibold leading-[1.12] tracking-[-0.04em] text-ink sm:text-[2.5rem] lg:text-[2.9rem]">
              Меньше зубрёжки.
              <br className="hidden sm:block" /> Больше практики.
            </h2>
          </div>
          <p className="max-w-md text-pretty text-[0.95rem] leading-relaxed text-muted lg:pb-1.5 lg:text-base">
            Lale не заставляет перелистывать длинные списки. Вы вспоминаете
            слово сами, а мы возвращаем его ровно тогда, когда оно почти
            выветрилось из памяти.
          </p>
        </div>

        <div className="mt-10 grid gap-4 sm:mt-12 md:grid-cols-3">
          {STEPS.map((step) => {
            const Icon = step.icon;

            return (
              <article
                key={step.number}
                className="group relative flex flex-col rounded-[1.75rem] border border-line bg-bg/60 p-6 transition-all duration-300 hover:-translate-y-1 hover:border-line-strong hover:bg-surface hover:shadow-soft sm:p-7"
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute right-6 top-5 font-display text-[2.6rem] font-semibold leading-none tracking-[-0.06em] text-ink/[0.06]"
                >
                  {step.number}
                </span>

                <span
                  className={cn(
                    "flex h-12 w-12 items-center justify-center rounded-2xl",
                    step.iconClass,
                  )}
                >
                  <Icon className="h-[1.35rem] w-[1.35rem]" />
                </span>

                <h3 className="mt-7 max-w-[15rem] font-display text-[1.18rem] font-semibold leading-snug tracking-[-0.03em] text-ink sm:text-[1.28rem]">
                  {step.title}
                </h3>
                <p className="mt-3.5 text-[0.93rem] leading-relaxed text-muted">
                  {step.text}
                </p>

                <div className="mt-auto pt-7">
                  <div className="border-t border-line pt-5">
                    <StepVisual visual={step.visual} />
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
