"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { ThemeToggle } from "@/components/layout/ThemeToggle";
import {
  ArrowRightIcon,
  CloseIcon,
  MenuIcon,
} from "@/components/ui/Icons";
import { Logo } from "@/components/ui/Logo";
import { NAV_LINKS } from "@/lib/site";

export function Header() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  useEffect(() => {
    if (!isMenuOpen) {
      return;
    }

    function handleKeyDown(event: KeyboardEvent): void {
      if (event.key === "Escape") {
        setIsMenuOpen(false);
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isMenuOpen]);

  function closeMenu(): void {
    setIsMenuOpen(false);
  }

  return (
    <header className="sticky top-0 z-50 border-b border-line/70 bg-bg/85 backdrop-blur-xl">
      <div className="container-page flex h-[4.5rem] items-center justify-between gap-3">
        <Logo />

        <nav
          aria-label="Основная навигация"
          className="hidden items-center gap-0.5 xl:flex"
        >
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-full px-3 py-2 text-sm font-semibold text-muted transition-colors hover:bg-surface hover:text-ink xl:px-3.5"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <ThemeToggle />
          <Link
            href="/login"
            className="hidden h-11 items-center rounded-full px-3.5 text-sm font-bold text-ink-soft transition-colors hover:bg-surface hover:text-ink md:inline-flex"
          >
            Войти
          </Link>
          <Link
            href="/register"
            className="hidden h-11 items-center gap-2 rounded-full bg-ink px-4 text-sm font-bold text-bg transition-transform hover:-translate-y-0.5 sm:inline-flex xl:px-5"
          >
            Начать бесплатно
            <ArrowRightIcon className="h-4 w-4" />
          </Link>
          <button
            type="button"
            onClick={() => setIsMenuOpen((isOpen) => !isOpen)}
            aria-expanded={isMenuOpen}
            aria-controls="mobile-menu"
            aria-label={isMenuOpen ? "Закрыть меню" : "Открыть меню"}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-line bg-surface/70 text-ink transition-colors hover:bg-surface xl:hidden"
          >
            {isMenuOpen ? (
              <CloseIcon className="h-5 w-5" />
            ) : (
              <MenuIcon className="h-5 w-5" />
            )}
          </button>
        </div>
      </div>

      {isMenuOpen ? (
        <div
          id="mobile-menu"
          className="absolute inset-x-0 top-full border-b border-line bg-bg/96 shadow-soft backdrop-blur-xl xl:hidden"
        >
          <nav
            aria-label="Мобильная навигация"
            className="container-page flex flex-col gap-1 py-5"
          >
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={closeMenu}
                className="flex items-center justify-between rounded-2xl px-4 py-3 text-base font-semibold text-ink-soft transition-colors hover:bg-surface hover:text-ink"
              >
                {link.label}
                <ArrowRightIcon className="h-4 w-4 text-muted" />
              </Link>
            ))}
            <Link
              href="/login"
              onClick={closeMenu}
              className="flex items-center justify-between rounded-2xl px-4 py-3 text-base font-semibold text-ink-soft transition-colors hover:bg-surface hover:text-ink"
            >
              Войти
              <ArrowRightIcon className="h-4 w-4 text-muted" />
            </Link>
            <Link
              href="/register"
              onClick={closeMenu}
              className="mt-3 inline-flex h-12 items-center justify-center gap-2 rounded-full bg-ink px-5 text-sm font-bold text-bg"
            >
              Начать бесплатно
              <ArrowRightIcon className="h-4 w-4" />
            </Link>
          </nav>
        </div>
      ) : null}
    </header>
  );
}
