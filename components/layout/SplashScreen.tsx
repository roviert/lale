"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { SparkleIcon, TulipMark } from "@/components/ui/Icons";
import { cn } from "@/lib/cn";

/** Заставка держится не меньше 5 секунд (5,2 с + плавное исчезновение 0,5 с). */
export const SPLASH_DURATION_MS = 5200;
export const SPLASH_FADE_MS = 500;

export function SplashScreen() {
  const [phase, setPhase] = useState<"loading" | "leaving" | "done">("loading");
  const [progress, setProgress] = useState(0);

  const mountedAtRef = useRef<number | null>(null);
  const rafRef = useRef<number>(0);
  const finishTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const doneTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const restoreScrollRef = useRef<(() => void) | null>(null);

  const handleSkip = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    if (finishTimerRef.current) {
      clearTimeout(finishTimerRef.current);
      finishTimerRef.current = null;
    }
    if (doneTimerRef.current) {
      clearTimeout(doneTimerRef.current);
      doneTimerRef.current = null;
    }

    if (mountedAtRef.current !== null) {
      document.documentElement.dataset.splashDurationMs = String(
        Math.round(performance.now() - mountedAtRef.current),
      );
    }
    document.documentElement.dataset.splashCompleted = "skip";
    restoreScrollRef.current?.();
    setProgress(100);
    setPhase("done");
  }, []);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    let restored = false;

    document.body.style.overflow = "hidden";

    const restoreScroll = () => {
      if (restored) {
        return;
      }
      restored = true;
      document.body.style.overflow = previousOverflow;
    };
    restoreScrollRef.current = restoreScroll;

    const mountedAt = performance.now();
    mountedAtRef.current = mountedAt;
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    if (prefersReducedMotion) {
      // При prefers-reduced-motion никакого движения: статичный экран на 100%.
      rafRef.current = requestAnimationFrame(() => setProgress(100));
    } else {
      const tick = (now: number) => {
        const next = Math.min(
          100,
          Math.round(((now - mountedAt) / SPLASH_DURATION_MS) * 100),
        );
        setProgress((current) => (current === next ? current : next));
        if (now - mountedAt < SPLASH_DURATION_MS) {
          rafRef.current = requestAnimationFrame(tick);
        }
      };
      rafRef.current = requestAnimationFrame(tick);
    }

    finishTimerRef.current = setTimeout(() => {
      setProgress(100);
      setPhase("leaving");
    }, SPLASH_DURATION_MS);

    doneTimerRef.current = setTimeout(() => {
      document.documentElement.dataset.splashDurationMs = String(
        Math.round(performance.now() - mountedAt),
      );
      document.documentElement.dataset.splashCompleted = "full";
      restoreScroll();
      setPhase("done");
    }, SPLASH_DURATION_MS + SPLASH_FADE_MS);

    return () => {
      cancelAnimationFrame(rafRef.current);
      if (finishTimerRef.current) {
        clearTimeout(finishTimerRef.current);
      }
      if (doneTimerRef.current) {
        clearTimeout(doneTimerRef.current);
      }
      restoreScroll();
    };
  }, []);

  if (phase === "done") {
    return null;
  }

  return (
    <div
      role="status"
      aria-label="Загрузка сайта Lale"
      data-testid="splash-screen"
      data-phase={phase}
      className={cn(
        "fixed inset-0 z-[200] flex flex-col items-center justify-center overflow-hidden bg-bg px-6 text-center",
        phase === "leaving"
          ? "pointer-events-none opacity-0 transition-opacity duration-500 motion-reduce:transition-none"
          : "opacity-100",
      )}
    >
      <div
        aria-hidden="true"
        className="hero-glow pointer-events-none absolute inset-0"
      />
      <div
        aria-hidden="true"
        className="dot-grid pointer-events-none absolute inset-0 opacity-60"
      />

      <span className="sr-only">Загрузка сайта Lale, подождите несколько секунд</span>

      <div className="relative flex flex-col items-center" aria-hidden="true">
        <div className="relative flex items-center justify-center">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute h-52 w-52 rounded-full bg-accent/15 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-8 -right-12 h-40 w-40 rounded-full bg-deck-teal/15 blur-3xl"
          />

          <div className="relative flex h-32 w-32 items-center justify-center rounded-[2.25rem] border border-line-strong bg-surface shadow-card sm:h-36 sm:w-36">
            <span
              aria-hidden="true"
              className="splash-ring pointer-events-none absolute inset-0 rounded-[2.25rem] border-2 border-accent/45"
            />
            <span
              aria-hidden="true"
              className="splash-ring splash-ring-delayed pointer-events-none absolute inset-0 rounded-[2.25rem] border-2 border-deck-teal/40"
            />
            <TulipMark className="splash-bloom h-20 w-auto text-ink sm:h-24" />
            <SparkleIcon className="animate-pulse-soft absolute -right-3 -top-3 h-6 w-6 text-accent" />
          </div>
        </div>

        <p className="mt-8 font-display text-4xl font-semibold leading-none tracking-[-0.05em] text-ink sm:text-5xl">
          lale<span className="text-accent">.</span>
        </p>
        <p className="mt-3 text-pretty text-sm text-muted sm:text-base">
          Турецкий, который остаётся в голове
        </p>
      </div>

      <div className="mt-10 w-full max-w-60 sm:max-w-64">
        <div
          role="progressbar"
          aria-label="Загрузка"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
          data-testid="splash-progressbar"
          className="h-1.5 w-full overflow-hidden rounded-full bg-surface-2"
        >
          <div
            className="h-full rounded-full bg-accent"
            style={{ width: `${progress}%` }}
          />
        </div>
        <div
          aria-hidden="true"
          className="mt-3 flex items-center justify-between text-xs font-bold text-muted"
        >
          <span className="inline-flex items-center gap-1.5">
            Загрузка
            <span className="inline-flex items-center gap-0.5">
              <span className="animate-pulse-soft h-1 w-1 rounded-full bg-accent" />
              <span
                className="animate-pulse-soft h-1 w-1 rounded-full bg-accent"
                style={{ animationDelay: "200ms" }}
              />
              <span
                className="animate-pulse-soft h-1 w-1 rounded-full bg-accent"
                style={{ animationDelay: "400ms" }}
              />
            </span>
          </span>
          <span className="tabular-nums text-ink" data-testid="splash-percent">
            {progress}%
          </span>
        </div>
      </div>

      <button
        type="button"
        onClick={handleSkip}
        data-testid="splash-skip"
        className="mt-10 inline-flex h-10 items-center justify-center rounded-full border border-line bg-surface/70 px-4 text-xs font-semibold text-muted transition-colors hover:border-line-strong hover:text-ink"
      >
        Пропустить
      </button>
    </div>
  );
}
