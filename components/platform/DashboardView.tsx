"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { useAccount } from "@/components/platform/account-context";
import {
  ArrowRightIcon,
  BookIcon,
  CheckIcon,
  ClockIcon,
  CompassIcon,
  FlameIcon,
  LayersIcon,
  ListIcon,
  SparkleIcon,
  StarIcon,
  TypeIcon,
} from "@/components/ui/Icons";
import { CARDS } from "@/data/cards";
import { formatDaysShort, pluralizeRu } from "@/lib/format";
import { formatRuDate, TRIAL_DAYS, formatUzs, MONTHLY_PRICE_UZS } from "@/lib/subscription";
import { countLearned, getReviewsToday, getStreak } from "@/lib/srs";
import { VOCAB_WORDS, countVocabStatuses } from "@/lib/vocab";
import {
  XP_DAILY_GOAL_BONUS,
  XP_DAILY_LOGIN_BONUS,
  XP_GRAMMAR_TOPIC,
  XP_NEW_LEARNED_CARD,
  XP_PER_RATING,
  XP_VOCAB_LEARNED,
} from "@/lib/xp";
import { GRAMMAR_TOPIC_IDS } from "@/lib/grammarTopics";

export function DashboardView() {
  const { user, access, levelInfo, bundle, hydrated } = useAccount();
  const [now, setNow] = useState(0);

  useEffect(() => {
    const tick = () => setNow(Date.now());
    const timeoutId = setTimeout(tick, 0);
    const intervalId = setInterval(tick, 60_000);
    return () => {
      clearTimeout(timeoutId);
      clearInterval(intervalId);
    };
  }, []);

  const effectiveNow = now || access.endsAt - access.daysLeft * 86_400_000;
  const learnedCards = hydrated ? countLearned(bundle.trainer) : 0;
  const streak = hydrated ? getStreak(bundle.trainer.activity, effectiveNow) : 0;
  const reviewsToday = hydrated
    ? getReviewsToday(bundle.trainer, effectiveNow)
    : 0;
  const vocabCounts = countVocabStatuses(VOCAB_WORDS, bundle.vocab);
  const completedGrammar = GRAMMAR_TOPIC_IDS.filter(
    (id) => bundle.grammar.completed[id] !== undefined,
  ).length;

  const firstName = user.name.trim().split(/\s+/)[0] || user.name;

  const quickLinks = [
    {
      href: "/app/trainer",
      title: "Тренажёр карточек",
      text: "Интервальные повторения с озвучкой. Оценивайте карточки и получайте XP.",
      icon: LayersIcon,
      testId: "quick-trainer",
      meta: `${reviewsToday} / ${bundle.trainer.dailyGoal} по цели дня`,
    },
    {
      href: "/app/words",
      title: "Слова по колодам",
      text: "Все 7 тематических колод: от приветствий до животных и местоимений.",
      icon: ListIcon,
      testId: "quick-words",
      meta: `${learnedCards} из ${CARDS.length} карточек изучено`,
    },
    {
      href: "/app/vocab",
      title: "Словарь 5000",
      text: "5000 самых частотных турецких слов с переводом и озвучкой; у первых 500 есть примеры и аудио.",
      icon: BookIcon,
      testId: "quick-vocab",
      meta: `Выучено ${vocabCounts.learned} из 5000`,
    },
    {
      href: "/app/grammar",
      title: "Грамматика",
      text: "Времена глаголов, падежи существительных и склонение местоимений.",
      icon: TypeIcon,
      testId: "quick-grammar",
      meta: `Изучено тем: ${completedGrammar} из 3`,
    },
    {
      href: "/app/alphabet",
      title: "Турецкая азбука",
      text: "29 букв с правилами чтения, примерами и произношением каждой буквы.",
      icon: CompassIcon,
      testId: "quick-alphabet",
      meta: "29 букв с озвучкой",
    },
  ];

  const trialPercent =
    access.status === "trialing"
      ? Math.min(100, Math.max(0, Math.round((access.daysLeft / TRIAL_DAYS) * 100)))
      : access.status === "active"
        ? Math.min(100, Math.max(0, Math.round((access.daysLeft / 30) * 100)))
        : 0;

  return (
    <div className="space-y-8" data-testid="dashboard-page">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent">
            Личный кабинет Lale
          </p>
          <h1 className="mt-2 text-balance font-display text-2xl font-semibold tracking-[-0.035em] text-ink sm:text-4xl">
            Здравствуйте, {firstName}!
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted sm:text-base">
            Прогресс и очки XP сохраняются в вашем аккаунте на сервере — учитесь с любого устройства.
          </p>
        </div>
        <Link
          href="/app/trainer"
          className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-accent px-6 text-sm font-extrabold text-on-accent shadow-soft transition-colors hover:bg-accent-strong"
          data-testid="dashboard-start-training"
        >
          Начать тренировку
          <ArrowRightIcon className="h-4 w-4" />
        </Link>
      </header>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* XP и уровень */}
        <section
          className="rounded-[1.75rem] border border-line bg-surface p-6 shadow-soft sm:p-7"
          aria-labelledby="dash-level-heading"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-muted">
                Ваш уровень
              </p>
              <h2
                id="dash-level-heading"
                className="mt-1 font-display text-xl font-semibold tracking-[-0.03em] text-ink sm:text-2xl"
              >
                Уровень {levelInfo.level} · {levelInfo.title}
              </h2>
            </div>
            <span className="rounded-2xl bg-accent-soft px-3.5 py-2 text-sm font-extrabold text-accent tabular-nums">
              {levelInfo.totalXp} XP
            </span>
          </div>

          <div className="mt-5 h-3 overflow-hidden rounded-full bg-surface-2">
            <div
              className="h-full rounded-full bg-accent transition-all"
              style={{
                width: `${Math.max(2, Math.round(levelInfo.progressFraction * 100))}%`,
              }}
            />
          </div>
          <p className="mt-2.5 text-xs text-muted">
            {levelInfo.xpIntoLevel} из {levelInfo.xpForNextLevel} XP до уровня {levelInfo.level + 1}
          </p>

          <div className="mt-5 grid gap-2 rounded-2xl bg-bg/60 p-4 text-xs text-muted sm:grid-cols-2">
            <p>
              Карточка: +{XP_PER_RATING.again}…{XP_PER_RATING.know} XP за оценку
            </p>
            <p>Первая карточка выучена: +{XP_NEW_LEARNED_CARD} XP</p>
            <p>Слово в словаре: +{XP_VOCAB_LEARNED} XP</p>
            <p>Тема грамматики: +{XP_GRAMMAR_TOPIC} XP</p>
            <p>Цель дня: +{XP_DAILY_GOAL_BONUS} XP</p>
            <p>Ежедневный вход: +{XP_DAILY_LOGIN_BONUS} XP</p>
          </div>
        </section>

        {/* Подписка */}
        <section
          className="flex flex-col justify-between rounded-[1.75rem] border border-line bg-surface p-6 shadow-soft sm:p-7"
          aria-labelledby="dash-access-heading"
          data-testid="dashboard-access-card"
        >
          <div>
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-muted">
                Доступ к платформе
              </p>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                  access.hasAccess
                    ? "bg-surface-2 text-good"
                    : "bg-accent-soft text-accent"
                }`}
              >
                <ClockIcon className="h-3.5 w-3.5" />
                {access.label}
              </span>
            </div>

            <h2
              id="dash-access-heading"
              className="mt-4 font-display text-xl font-semibold tracking-[-0.03em] text-ink sm:text-2xl"
            >
              {access.status === "trialing" ? (
                <>
                  Бесплатно ещё{" "}
                  <span data-testid="dashboard-trial-days">
                    {access.daysLeft} {pluralizeRu(access.daysLeft, ["день", "дня", "дней"])}
                  </span>
                </>
              ) : access.status === "active" ? (
                <>Оплачено до {formatRuDate(access.endsAt)}</>
              ) : (
                <>Пробный период завершён</>
              )}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              {access.status === "trialing"
                ? `Первые 2 месяца (${TRIAL_DAYS} дней) — бесплатно. Бесплатный период действует до ${formatRuDate(access.endsAt)}. Затем ${formatUzs(MONTHLY_PRICE_UZS)} в месяц, без автосписаний.`
                : access.status === "active"
                  ? `Следующий месяц можно оплатить заранее — дни добавятся к текущему сроку (${formatDaysShort(access.daysLeft)} осталось).`
                  : `Продлите доступ за ${formatUzs(MONTHLY_PRICE_UZS)} в месяц — весь накопленный прогресс сохранён.`}
            </p>

            <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-surface-2">
              <div
                className={`h-full rounded-full ${access.hasAccess ? "bg-good" : "bg-accent"}`}
                style={{ width: `${Math.max(3, trialPercent)}%` }}
              />
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link
              href="/app/billing"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-ink px-5 text-xs font-bold text-bg transition-opacity hover:opacity-90"
              data-testid="dashboard-billing-link"
            >
              Подписка и оплата
              <ArrowRightIcon className="h-3.5 w-3.5" />
            </Link>
            <span className="text-xs text-muted">
              {formatUzs(MONTHLY_PRICE_UZS)} / месяц после пробного периода
            </span>
          </div>
        </section>
      </div>

      {/* Статистика */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {[
          {
            label: "Карточек изучено",
            value: `${learnedCards}`,
            sub: `из ${CARDS.length} в тренажёре`,
            icon: CheckIcon,
            testId: "stat-learned-cards",
          },
          {
            label: "Серия дней",
            value: `${streak}`,
            sub: pluralizeRu(streak, ["день подряд", "дня подряд", "дней подряд"]),
            icon: FlameIcon,
            testId: "stat-streak",
          },
          {
            label: "Повторено сегодня",
            value: `${reviewsToday}`,
            sub: `цель дня — ${bundle.trainer.dailyGoal}`,
            icon: ClockIcon,
            testId: "stat-reviews-today",
          },
          {
            label: "Словарь 5000",
            value: `${vocabCounts.learned}`,
            sub: `ещё ${vocabCounts.repeat} на повторении`,
            icon: StarIcon,
            testId: "stat-vocab-learned",
          },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className="rounded-2xl border border-line bg-surface p-4 sm:p-5"
              data-testid={stat.testId}
            >
              <div className="flex items-center justify-between gap-2 text-muted">
                <span className="text-xs font-semibold">{stat.label}</span>
                <Icon className="h-4 w-4 shrink-0 text-accent" />
              </div>
              <p className="mt-3 font-display text-2xl font-semibold text-ink tabular-nums sm:text-3xl">
                {stat.value}
              </p>
              <p className="mt-1 text-xs text-muted">{stat.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Быстрые переходы */}
      <section aria-labelledby="quick-links-heading">
        <h2
          id="quick-links-heading"
          className="font-display text-lg font-semibold tracking-[-0.025em] text-ink sm:text-xl"
        >
          Разделы обучения
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {quickLinks.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                data-testid={item.testId}
                className="group flex flex-col justify-between rounded-2xl border border-line bg-surface p-5 transition-all hover:-translate-y-0.5 hover:border-accent/40 hover:shadow-soft"
              >
                <div>
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-accent-soft text-accent">
                    <Icon className="h-5 w-5" />
                  </span>
                  <h3 className="mt-4 text-base font-bold text-ink">{item.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-muted sm:text-sm">
                    {item.text}
                  </p>
                </div>
                <div className="mt-4 flex items-center justify-between gap-2 border-t border-line pt-3 text-xs">
                  <span className="font-semibold text-ink-soft">{item.meta}</span>
                  <ArrowRightIcon className="h-4 w-4 text-accent transition-transform group-hover:translate-x-0.5" />
                </div>
              </Link>
            );
          })}

          <div className="flex flex-col justify-between rounded-2xl border border-dashed border-line-strong bg-surface/50 p-5">
            <div>
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-surface-2 text-ink">
                <SparkleIcon className="h-5 w-5" />
              </span>
              <h3 className="mt-4 text-base font-bold text-ink">Один аккаунт — все устройства</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-muted sm:text-sm">
                Ваши оценки карточек, отметки в словаре 5000 и изученные темы грамматики хранятся на сервере. Выученные слова и XP не теряются при смене браузера.
              </p>
            </div>
            <Link
              href="/app/profile"
              className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-accent hover:underline"
            >
              Настройки профиля
              <ArrowRightIcon className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
