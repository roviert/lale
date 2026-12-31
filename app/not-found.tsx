import type { Metadata } from "next";
import Link from "next/link";

import { ArrowLeftIcon, TulipMark } from "@/components/ui/Icons";

export const metadata: Metadata = {
  title: "Страница не найдена",
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return (
    <main id="main">
    <section className="relative overflow-hidden">
      <div className="hero-glow pointer-events-none absolute inset-0" />
      <div className="container-page relative flex min-h-[62vh] flex-col items-center justify-center py-20 text-center">
        <TulipMark className="h-14 w-auto text-ink" />
        <p className="mt-7 font-display text-sm font-semibold uppercase tracking-[0.22em] text-accent">
          Ошибка 404
        </p>
        <h1 className="mt-4 max-w-2xl text-balance font-display text-3xl font-semibold leading-[1.12] tracking-[-0.04em] sm:text-5xl">
          Кажется, эта страница уехала в Стамбул
        </h1>
        <p className="mt-5 max-w-lg text-pretty text-base leading-relaxed text-muted">
          Адрес не существует или был изменён. Зато все 84 карточки и тренажёр
          ждут на главной — возвращайтесь.
        </p>
        <Link
          href="/"
          className="mt-8 inline-flex h-12 items-center gap-2 rounded-full bg-ink px-6 text-sm font-bold text-bg transition-transform hover:-translate-y-0.5"
        >
          <ArrowLeftIcon className="h-4 w-4" />
          На главную
        </Link>
      </div>
    </section>
    </main>
  );
}
