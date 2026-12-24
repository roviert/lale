import { Trainer } from "@/components/trainer/Trainer";

export function TrainerSection() {
  return (
    <section
      id="trainer"
      className="relative scroll-mt-20 py-20 sm:py-24 lg:py-28"
    >
      <div className="container-page">
        <div className="mb-9 flex flex-col gap-5 sm:mb-11 lg:flex-row lg:items-end lg:justify-between lg:gap-12">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-accent">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" />
              Тренажёр
            </p>
            <h2 className="mt-4 text-balance font-display text-[1.8rem] font-semibold leading-[1.12] tracking-[-0.04em] text-ink sm:text-[2.5rem] lg:text-[2.9rem]">
              Попробуйте прямо сейчас
            </h2>
          </div>
          <p className="max-w-md text-pretty text-[0.95rem] leading-relaxed text-muted lg:pb-1.5 lg:text-base">
            Без регистрации и установки: выберите цель, нажмите «Тренировать»
            и оценивайте себя честно. Прогресс останется в этом браузере.
          </p>
        </div>

        <Trainer />
      </div>
    </section>
  );
}
