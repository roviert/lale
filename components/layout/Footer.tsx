import Link from "next/link";

import { SparkleIcon } from "@/components/ui/Icons";
import { Logo } from "@/components/ui/Logo";
import { NAV_LINKS } from "@/lib/site";

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-line bg-surface/55">
      <div className="container-page py-12 sm:py-14">
        <div className="grid gap-10 md:grid-cols-[1.2fr_0.8fr] md:items-start">
          <div className="max-w-md">
            <Logo markClassName="h-9" wordClassName="text-2xl" />
            <p className="mt-4 text-[0.95rem] leading-relaxed text-muted">
              Турецкий, который остаётся в голове. Карточки, грамматика,
              словарь из 5000 слов и интервальные повторения в личном кабинете.
            </p>
            <p className="mt-5 inline-flex items-center gap-2 rounded-full border border-line bg-bg/60 px-3.5 py-1.5 text-xs font-semibold text-ink-soft">
              <SparkleIcon className="h-3.5 w-3.5 text-accent" />
              2 месяца бесплатно · далее 79 000 сум/мес
            </p>
          </div>

          <nav
            aria-label="Навигация в подвале"
            className="grid grid-cols-2 gap-x-8 gap-y-3 text-sm md:justify-items-end"
          >
            {[
              ...NAV_LINKS,
              { href: "/app", label: "Личный кабинет" },
              { href: "/login", label: "Войти" },
            ].map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="w-fit font-semibold text-ink-soft transition-colors hover:text-accent"
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-line pt-6 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>© {year} Lale. Учитесь в своём темпе.</p>
          <p className="font-medium">Merhaba → tanıştığımıza memnun oldum.</p>
        </div>
      </div>
    </footer>
  );
}
