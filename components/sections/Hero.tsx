import Link from "next/link";

import { SpeakButton } from "@/components/audio/SpeakButton";
import {
  ArrowRightIcon,
  CheckIcon,
  ClockIcon,
  SparkleIcon,
  TulipMark,
} from "@/components/ui/Icons";
import { cardExampleAudioSrc, cardWordAudioSrc } from "@/lib/audio";

const HERO_FACTS = [
  {
    value: "84",
    label: "слова с переводом и живым примером",
  },
  {
    value: "7",
    label: "тематических колод",
  },
  {
    value: "≈ 3 мин",
    label: "занимает один подход из 10 карточек",
  },
] as const;

const HERO_BENEFITS = [
  "2 месяца бесплатно",
  "Прогресс и XP в аккаунте",
  "Потом 79 000 сум/мес",
] as const;

export function Hero() {
  return (
    <section className="relative overflow-hidden pb-14 pt-10 sm:pb-20 sm:pt-16 lg:pb-24 lg:pt-20">
      <div
        aria-hidden="true"
        className="hero-glow pointer-events-none absolute inset-0"
      />
      <div
        aria-hidden="true"
        className="dot-grid pointer-events-none absolute right-0 top-0 hidden h-[560px] w-[48%] opacity-70 lg:block"
      />

      <div className="container-page relative">
        <div className="grid items-center gap-14 lg:grid-cols-[1.04fr_0.96fr] lg:gap-10 xl:gap-14">
          <div className="max-w-[38rem]">
            <p className="animate-rise inline-flex items-center gap-2 rounded-full border border-line bg-surface/70 px-3.5 py-2 text-[0.7rem] font-bold text-ink-soft backdrop-blur-sm sm:text-xs">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-accent-soft text-accent">
                <SparkleIcon className="h-3 w-3" />
              </span>
              Турецкий · 5 минут в день · 2 месяца бесплатно
            </p>

            <h1 className="animate-rise mt-6 pb-2 text-balance font-display text-[2.2rem] font-semibold leading-[1.08] tracking-[-0.045em] text-ink [animation-delay:70ms] sm:text-[3.1rem] lg:text-[3.25rem] xl:text-[3.5rem]">
              Турецкий, который остаётся{" "}
              <span className="relative inline-block text-accent">
                в голове.
                <svg
                  aria-hidden="true"
                  viewBox="0 0 220 12"
                  preserveAspectRatio="none"
                  fill="none"
                  className="absolute -bottom-1.5 left-0 h-2.5 w-full text-accent/45 sm:-bottom-2 sm:h-3"
                >
                  <path
                    d="M3 8.5C48 3.5 112 2.5 217 6.5"
                    stroke="currentColor"
                    strokeWidth="4"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
            </h1>

            <p className="animate-rise mt-6 max-w-[31rem] text-pretty text-base leading-relaxed text-muted [animation-delay:140ms] sm:text-lg">
              Lale — короткие подходы по карточкам, которые подстраиваются под
              вашу память. 84 турецких слова с примерами: от «merhaba» и животных
              до местоимений и поездок.
            </p>

            <div className="animate-rise mt-8 flex flex-col gap-3 [animation-delay:210ms] sm:flex-row sm:items-center">
              <Link
                href="/register"
                className="inline-flex h-14 items-center justify-center gap-2.5 rounded-full bg-accent px-7 text-sm font-extrabold text-on-accent shadow-soft transition-all hover:-translate-y-0.5 hover:bg-accent-strong"
              >
                Начать 2 месяца бесплатно
                <ArrowRightIcon className="h-4 w-4" />
              </Link>
              <Link
                href="/pricing"
                className="inline-flex h-14 items-center justify-center rounded-full border border-line-strong bg-surface/50 px-7 text-sm font-bold text-ink transition-colors hover:border-ink hover:bg-surface"
              >
                Тарифы
              </Link>
            </div>

            <ul className="animate-rise mt-6 flex flex-wrap gap-x-5 gap-y-2 text-xs font-semibold text-muted [animation-delay:280ms] sm:text-[0.8rem]">
              {HERO_BENEFITS.map((benefit) => (
                <li key={benefit} className="inline-flex items-center gap-1.5">
                  <CheckIcon className="h-3.5 w-3.5 text-good" />
                  {benefit}
                </li>
              ))}
            </ul>
          </div>

          <div className="relative mx-auto w-full max-w-[29rem] px-3 pb-3 pt-7 sm:px-0 sm:pb-4 sm:pt-8">
            <div
              aria-hidden="true"
              className="absolute right-0 top-9 hidden h-[74%] w-[72%] rotate-[6deg] rounded-[2rem] bg-deck-teal shadow-soft sm:block"
            >
              <div className="relative h-full w-full overflow-hidden rounded-[2rem]">
                <span className="absolute left-6 top-6 font-display text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-white/75">
                  bugünün kelimesi
                </span>
                <TulipMark className="absolute -bottom-2 right-5 h-32 w-auto text-white/20" />
                <p className="absolute bottom-7 left-6 max-w-[12rem] text-sm font-semibold leading-snug text-white/85">
                  Маленькими шагами — далеко.
                </p>
              </div>
            </div>

            <div className="animate-float relative sm:pr-9">
              <div className="rotate-[-2deg] rounded-[1.9rem] border border-line bg-surface p-5 shadow-card sm:p-7">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[0.64rem] font-bold uppercase tracking-[0.16em] text-muted">
                    Карточка 01 / 84
                  </span>
                  <span className="rounded-full bg-accent-soft px-2.5 py-1 text-[0.64rem] font-bold text-accent">
                    Новое слово
                  </span>
                </div>

                <div className="mt-7 sm:mt-8">
                  <div className="flex items-start justify-between gap-3">
                    <p className="min-w-0 break-words font-display text-[2.55rem] font-semibold leading-none tracking-[-0.05em] text-ink sm:text-[3.2rem]">
                      merhaba
                    </p>
                    <SpeakButton
                      audioKey="card-word-greetings-merhaba"
                      src={cardWordAudioSrc("greetings-merhaba")}
                      text="merhaba"
                      label="слово «merhaba»"
                      testId="hero-word-audio"
                      className="mt-1"
                    />
                  </div>
                  <p className="mt-3 text-base font-bold text-accent sm:text-lg">
                    привет, здравствуйте
                  </p>
                </div>

                <div className="mt-6 border-t border-dashed border-line-strong pt-5 sm:mt-7">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-[0.62rem] font-bold uppercase tracking-[0.16em] text-accent">
                        Пример
                      </p>
                      <p className="mt-2 break-words text-[0.95rem] font-bold leading-relaxed text-ink sm:text-base">
                        Merhaba, nasılsın?
                      </p>
                      <p className="mt-0.5 text-sm leading-relaxed text-muted">
                        Привет, как дела?
                      </p>
                    </div>
                    <SpeakButton
                      audioKey="card-example-greetings-merhaba"
                      src={cardExampleAudioSrc("greetings-merhaba")}
                      text="Merhaba, nasılsın?"
                      label="пример «Merhaba, nasılsın?»"
                      testId="hero-example-audio"
                      size="sm"
                    />
                  </div>
                </div>

                <div className="mt-6 flex items-center justify-between gap-3 border-t border-line pt-4">
                  <span className="text-xs font-semibold text-muted">
                    Колода 01 · Приветствия
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-bg/80 px-2.5 py-1 text-[0.66rem] font-bold text-ink-soft">
                    <span className="h-1.5 w-1.5 rounded-full bg-deck-coral" />
                    A1
                  </span>
                </div>
              </div>
            </div>

            <div className="absolute right-0 top-0 z-10 inline-flex rotate-[3deg] items-center gap-2 rounded-2xl border border-line bg-surface px-3.5 py-2.5 shadow-soft sm:right-1">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-accent-soft text-accent">
                <ClockIcon className="h-3.5 w-3.5" />
              </span>
              <span className="text-xs font-extrabold text-ink">
                5 минут в день
              </span>
            </div>

            <div className="absolute bottom-0 left-0 z-10 inline-flex -rotate-[2deg] items-center gap-2 rounded-2xl border border-line bg-surface px-3.5 py-2.5 shadow-soft sm:left-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-good/10 text-good">
                <CheckIcon className="h-3.5 w-3.5" />
              </span>
              <span className="text-xs font-extrabold text-ink">
                Прогресс сохраняется сам
              </span>
            </div>
          </div>
        </div>

        <div className="animate-rise mt-14 grid overflow-hidden rounded-[1.75rem] border border-line bg-surface/55 backdrop-blur-sm [animation-delay:340ms] sm:mt-16 sm:grid-cols-3">
          {HERO_FACTS.map((fact) => (
            <div
              key={fact.value}
              className="flex items-baseline gap-4 border-b border-line px-5 py-5 last:border-b-0 sm:border-b-0 sm:border-r sm:px-7 sm:py-6 sm:last:border-r-0"
            >
              <span className="shrink-0 font-display text-2xl font-semibold tracking-[-0.04em] text-ink sm:text-[1.85rem]">
                {fact.value}
              </span>
              <span className="max-w-[13rem] text-sm leading-snug text-muted">
                {fact.label}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
