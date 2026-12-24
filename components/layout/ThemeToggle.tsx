"use client";

import { useSyncExternalStore } from "react";

import { MoonIcon, SunIcon } from "@/components/ui/Icons";
import { cn } from "@/lib/cn";

const THEME_CHANGE_EVENT = "lale:theme-change";

function subscribe(listener: () => void): () => void {
  window.addEventListener(THEME_CHANGE_EVENT, listener);
  return () => window.removeEventListener(THEME_CHANGE_EVENT, listener);
}

function getSnapshot(): boolean {
  return document.documentElement.classList.contains("dark");
}

function getServerSnapshot(): boolean {
  return false;
}

interface ThemeToggleProps {
  className?: string;
}

export function ThemeToggle({ className }: ThemeToggleProps) {
  const isDark = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );

  function toggleTheme(): void {
    const nextIsDark = !document.documentElement.classList.contains("dark");

    document.documentElement.classList.toggle("dark", nextIsDark);
    document.documentElement.style.colorScheme = nextIsDark ? "dark" : "light";

    try {
      window.localStorage.setItem("lale.theme", nextIsDark ? "dark" : "light");
    } catch {
      // Приватный режим или переполненное хранилище: тема просто не запомнится.
    }

    window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={
        isDark ? "Включить светлую тему" : "Включить тёмную тему"
      }
      className={cn(
        "inline-flex h-11 w-11 items-center justify-center rounded-full border border-line bg-surface/70 text-ink transition-colors hover:border-line-strong hover:bg-surface",
        className,
      )}
    >
      {isDark ? (
        <SunIcon className="h-[1.15rem] w-[1.15rem]" />
      ) : (
        <MoonIcon className="h-[1.15rem] w-[1.15rem]" />
      )}
    </button>
  );
}
