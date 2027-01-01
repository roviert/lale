import type { Metadata } from "next";
import Link from "next/link";

import {
  ArrowRightIcon,
  CheckIcon,
  CreditCardIcon,
  ShieldCheckIcon,
  SparkleIcon,
} from "@/components/ui/Icons";
import { pageOpenGraph } from "@/lib/site";
import { MONTHLY_PRICE_UZS, TRIAL_DAYS, formatUzs } from "@/lib/subscription";

export const metadata: Metadata = {
  title: "Тарифы — 2 месяца бесплатно, затем 79 000 сум в месяц",
  description:
    "Два месяца полного доступа к платформе Lale бесплатно после регистрации. Затем подписка 79 000 сум (UZS) в месяц: тренажёр, словарь 5000, грамматика, азбука и сохранение прогресса.",
  alternates: { canonical: "/pricing" },
  openGraph: pageOpenGraph("/pricing"),
};

const INCLUDED = [
  "84 карточки в 7 тематических колодах с озвучкой и примерами",
  "Умное интервальное повторение с дневной целью и серией дней",
  "Частотный словарь из 5000 слов с отметками «Выучено» и «Повторить»",
  "Полная грамматика: времена глаголов, падежи существительных и местоимений",
  "Азбука из 29 букв с подсказками и озвучкой каждой буквы",
  "Очки XP, уровни, звания и статистика обучения",
  "Сохранение прогресса в аккаунте и синхронизация между устройствами",
];

const PRICING_FAQ = [
  {
    question: "Что входит в 2 месяца бесплатно?",
    answer:
      "Всё без исключений. Сразу после регистрации вы получаете 60 дней полного доступа ко всем разделам платформы. Банковская карта при регистрации не нужна.",
  },
  {
    question: "Что будет через 2 месяца?",
    answer:
      "По окончании 60 бесплатных дней обучающие разделы кабинета переходят в режим ожидания оплаты. Ваш прогресс и аккаунт сохраняются. Оплатите месяц за 79 000 сум — и все разделы снова откроются вместе с вашим прогрессом.",
  },
  {
    question: "Списываются ли деньги автоматически?",
    answer:
      "Нет. Автопродления и скрытых списаний нет: вы сами решаете, когда оплатить следующий месяц. Если оплатите заранее — оплаченные дни добавятся к текущему сроку доступа и не сгорят.",
  },
  {
    question: "Как оплатить подписку?",
    answer:
      "В разделе «Подписка» личного кабинета картой через Payme или Click (узбекские сумы). Стоимость одного месяца — ровно 79 000 сум (7 900 000 тийин).",
  },
] as const;

const priceJsonLd = {
  "@context": "https://schema.org",
  "@type": "Product",
  name: "Lale — подписка на изучение турецкого языка",
  description:
    "Платформа для изучения турецкого: карточки с интервальным повторением, словарь 5000, грамматика, азбука, озвучка и личный кабинет.",
  offers: {
    "@type": "Offer",
    price: String(MONTHLY_PRICE_UZS),
    priceCurrency: "UZS",
    url: "/pricing",
    description: `2 месяца (${TRIAL_DAYS} дней) бесплатно, затем 79 000 сум в месяц`,
  },
};

export default function PricingPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(priceJsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <section className="relative overflow-hidden py-14 sm:py-20">
        <div className="hero-glow pointer-events-none absolute inset-0" />
        <div className="container-page relative">
          <div className="mx-auto max-w-2xl text-center">
            <p className="inline-flex items-center gap-2 rounded-full border border-line bg-surface/70 px-4 py-1.5 text-xs font-bold text-accent">
              <SparkleIcon className="h-3.5 w-3.5" />
              Прозрачный тариф без мелкого шрифта
            </p>
            <h1 className="mt-6 text-balance font-display text-3xl font-semibold leading-[1.1] tracking-[-0.04em] text-ink sm:text-5xl">
              2 месяца бесплатно. Дальше — {formatUzs(MONTHLY_PRICE_UZS)} в месяц.
            </h1>
            <p className="mt-5 text-pretty text-base leading-relaxed text-muted sm:text-lg">
              Начните сегодня без карты и оплаты. Когда бесплатный период закончится,
              вы решите — продолжать ли за {formatUzs(MONTHLY_PRICE_UZS)} в месяц.
            </p>
          </div>

          <div className="mx-auto mt-12 grid max-w-5xl gap-6 lg:grid-cols-2">
            <article
              className="relative overflow-hidden rounded-[2rem] border-2 border-accent bg-surface p-6 shadow-card sm:p-9"
              data-testid="pricing-card"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-1.5 bg-accent"
              />
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-bold uppercase tracking-[0.16em] text-accent">
                  Полный доступ Lale
                </span>
                <span className="rounded-full bg-accent-soft px-3 py-1 text-xs font-extrabold text-accent">
                  2 месяца в подарок
                </span>
              </div>

              <div className="mt-6 flex items-baseline gap-2">
                <span
                  className="font-display text-4xl font-semibold tracking-[-0.04em] text-ink sm:text-5xl"
                  data-testid="pricing-price"
                >
                  {formatUzs(MONTHLY_PRICE_UZS)}
                </span>
                <span className="text-sm font-semibold text-muted">/ месяц</span>
              </div>

              <p className="mt-4 rounded-2xl bg-bg/70 px-4 py-3 text-sm leading-relaxed text-ink-soft">
                Первые <strong>{TRIAL_DAYS} дней (2 месяца)</strong> —{" "}
                <strong className="text-good">0 сум</strong>. Платёжная карта не
                нужна, автосписаний нет.
              </p>

              <ul className="mt-6 space-y-3 text-sm text-ink-soft">
                {INCLUDED.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-good" />
                    <span className="leading-relaxed">{item}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link
                  href="/register"
                  className="inline-flex h-13 flex-1 items-center justify-center gap-2 rounded-full bg-accent px-6 py-3.5 text-sm font-extrabold text-on-accent shadow-soft transition-colors hover:bg-accent-strong"
                  data-testid="pricing-register-cta"
                >
                  Начать 2 месяца бесплатно
                  <ArrowRightIcon className="h-4 w-4" />
                </Link>
                <Link
                  href="/login"
                  className="inline-flex h-13 items-center justify-center rounded-full border border-line-strong px-5 text-sm font-bold text-ink transition-colors hover:bg-surface-2"
                >
                  Войти
                </Link>
              </div>
            </article>

            <div className="flex flex-col gap-6">
              <article className="rounded-[2rem] border border-line bg-surface/70 p-6 sm:p-8">
                <h2 className="font-display text-xl font-semibold tracking-[-0.03em] text-ink">
                  Как устроен платёж
                </h2>
                <ol className="mt-5 space-y-4 text-sm leading-relaxed text-muted">
                  <li className="flex gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent-soft text-xs font-extrabold text-accent">
                      1
                    </span>
                    <span>
                      <strong className="text-ink">Регистрируетесь по e-mail</strong> —
                      доступ ко всем разделам открывается сразу на {TRIAL_DAYS} дней.
                    </span>
                  </li>
                  <li className="flex gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent-soft text-xs font-extrabold text-accent">
                      2
                    </span>
                    <span>
                      <strong className="text-ink">Занимаетесь и копите XP</strong> —
                      прогресс сохраняется в аккаунте и не пропадёт ни через день, ни через месяц.
                    </span>
                  </li>
                  <li className="flex gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent-soft text-xs font-extrabold text-accent">
                      3
                    </span>
                    <span>
                      <strong className="text-ink">
                        После пробного периода оплачиваете {formatUzs(MONTHLY_PRICE_UZS)}
                      </strong>{" "}
                      в разделе «Подписка» — каждый оплаченный месяц добавляет 30 дней
                      доступа к текущей дате окончания.
                    </span>
                  </li>
                </ol>
              </article>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="flex items-start gap-3 rounded-2xl border border-line bg-surface/60 p-4">
                  <ShieldCheckIcon className="mt-0.5 h-5 w-5 shrink-0 text-good" />
                  <p className="text-xs leading-relaxed text-ink-soft">
                    <strong className="block text-ink">Без автосписаний</strong>
                    Никаких скрытых платежей с карты.
                  </p>
                </div>
                <div className="flex items-start gap-3 rounded-2xl border border-line bg-surface/60 p-4">
                  <CreditCardIcon className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
                  <p className="text-xs leading-relaxed text-ink-soft">
                    <strong className="block text-ink">Payme и Click</strong>
                    Оплата в сумах (UZS) через кассу.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="mx-auto mt-14 max-w-3xl">
            <h2 className="text-center font-display text-2xl font-semibold tracking-[-0.03em] text-ink">
              Вопросы о подписке
            </h2>
            <div className="mt-6 space-y-3">
              {PRICING_FAQ.map((item, index) => (
                <details
                  key={item.question}
                  open={index === 0}
                  className="group rounded-2xl border border-line bg-surface/70 px-5 py-4"
                >
                  <summary className="cursor-pointer list-none text-sm font-bold text-ink marker:hidden sm:text-base">
                    {item.question}
                  </summary>
                  <p className="mt-3 text-sm leading-relaxed text-muted">
                    {item.answer}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
