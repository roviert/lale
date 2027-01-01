"use client";

import { useEffect, useRef, useState } from "react";

import { cn } from "@/lib/cn";

/** Заставка держится 3 секунды, затем плавно исчезает за 350 мс. */
export const SPLASH_DURATION_MS = 3000;
export const SPLASH_FADE_MS = 350;

function TulipsScene() {
  return (
    <div
      className="splash-scene relative mx-auto w-[min(84vw,21rem)] sm:w-[25rem]"
      data-testid="splash-tulips"
      aria-hidden="true"
    >
      <div className="splash-glow pointer-events-none absolute left-1/2 top-1/2 h-[120%] w-[100%] -translate-x-1/2 -translate-y-1/2 rounded-full" />
      <svg
        viewBox="0 0 420 300"
        fill="none"
        className="relative h-auto w-full overflow-visible drop-shadow-[0_28px_36px_rgba(0,0,0,0.22)]"
      >
        <defs>
          <linearGradient id="splash-stem" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#3f9a78" />
            <stop offset="100%" stopColor="#1c5a48" />
          </linearGradient>
          <linearGradient id="splash-leaf-left" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#65c7a1" />
            <stop offset="100%" stopColor="#1f6d57" />
          </linearGradient>
          <linearGradient id="splash-leaf-right" x1="1" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#4eb28e" />
            <stop offset="100%" stopColor="#174c3d" />
          </linearGradient>
          <radialGradient id="splash-coral-front" cx="42%" cy="28%" r="78%">
            <stop offset="0%" stopColor="#ffc0a6" />
            <stop offset="38%" stopColor="#ff8062" />
            <stop offset="78%" stopColor="#de4c31" />
            <stop offset="100%" stopColor="#a92f20" />
          </radialGradient>
          <linearGradient id="splash-coral-side" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#f47155" />
            <stop offset="100%" stopColor="#9e2d20" />
          </linearGradient>
          <radialGradient id="splash-pink-front" cx="42%" cy="26%" r="80%">
            <stop offset="0%" stopColor="#ffd3df" />
            <stop offset="42%" stopColor="#f39ab4" />
            <stop offset="80%" stopColor="#c95b7c" />
            <stop offset="100%" stopColor="#8f3452" />
          </radialGradient>
          <linearGradient id="splash-pink-side" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ec8ca9" />
            <stop offset="100%" stopColor="#8d3352" />
          </linearGradient>
          <radialGradient id="splash-gold-front" cx="42%" cy="26%" r="80%">
            <stop offset="0%" stopColor="#fff0bf" />
            <stop offset="42%" stopColor="#f6c65b" />
            <stop offset="80%" stopColor="#d58f24" />
            <stop offset="100%" stopColor="#9a5f12" />
          </radialGradient>
          <linearGradient id="splash-gold-side" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#eeb548" />
            <stop offset="100%" stopColor="#9a5f12" />
          </linearGradient>
        </defs>

        <ellipse
          cx="211"
          cy="278"
          rx="132"
          ry="15"
          fill="currentColor"
          className="text-black/20 dark:text-black/50"
        />

        {/* Левый тюльпан */}
        <g className="splash-tulip splash-tulip-left">
          <path
            d="M126 272 C130 230 122 202 118 172"
            stroke="url(#splash-stem)"
            strokeWidth="6"
            strokeLinecap="round"
          />
          <path
            d="M123 258 C94 247 78 222 74 194 C99 201 117 220 124 244 Z"
            fill="url(#splash-leaf-left)"
          />
          <path
            d="M128 250 C153 238 166 215 170 190 C146 199 131 217 126 238 Z"
            fill="url(#splash-leaf-right)"
            opacity="0.9"
          />
          <g>
            <path
              d="M118 177 C88 166 76 130 86 86 C101 99 112 122 118 148 Z"
              fill="url(#splash-pink-side)"
            />
            <path
              d="M118 177 C148 166 160 130 150 86 C135 99 124 122 118 148 Z"
              fill="url(#splash-pink-side)"
              opacity="0.82"
            />
            <path
              d="M118 179 C94 160 88 118 101 74 C111 88 116 107 118 124 C120 107 125 88 135 74 C148 118 142 160 118 179 Z"
              fill="url(#splash-pink-front)"
            />
            <path
              d="M112 142 C107 120 108 101 113 87 C114 106 117 123 118 137 Z"
              fill="white"
              opacity="0.24"
            />
          </g>
        </g>

        {/* Правый тюльпан */}
        <g className="splash-tulip splash-tulip-right">
          <path
            d="M300 272 C297 232 306 202 310 172"
            stroke="url(#splash-stem)"
            strokeWidth="6"
            strokeLinecap="round"
          />
          <path
            d="M302 258 C331 247 347 222 351 194 C326 201 308 220 301 244 Z"
            fill="url(#splash-leaf-left)"
          />
          <path
            d="M298 250 C273 238 260 215 256 190 C280 199 295 217 300 238 Z"
            fill="url(#splash-leaf-right)"
            opacity="0.9"
          />
          <g>
            <path
              d="M310 177 C282 165 270 128 282 84 C297 98 306 122 310 148 Z"
              fill="url(#splash-gold-side)"
            />
            <path
              d="M310 177 C338 165 350 128 338 84 C323 98 314 122 310 148 Z"
              fill="url(#splash-gold-side)"
              opacity="0.82"
            />
            <path
              d="M310 179 C287 160 282 117 296 72 C305 86 309 106 310 123 C311 106 315 86 324 72 C338 117 333 160 310 179 Z"
              fill="url(#splash-gold-front)"
            />
            <path
              d="M305 142 C300 120 301 101 306 86 C307 105 309 122 310 137 Z"
              fill="white"
              opacity="0.3"
            />
          </g>
        </g>

        {/* Центральный тюльпан — самый крупный */}
        <g className="splash-tulip splash-tulip-center">
          <path
            d="M210 278 C206 238 214 204 210 160"
            stroke="url(#splash-stem)"
            strokeWidth="8"
            strokeLinecap="round"
          />
          <path
            d="M208 266 C166 254 142 222 136 180 C171 191 198 217 209 248 Z"
            fill="url(#splash-leaf-left)"
          />
          <path
            d="M213 262 C255 247 279 214 286 176 C250 188 223 215 212 244 Z"
            fill="url(#splash-leaf-right)"
            opacity="0.92"
          />
          <g>
            <path
              d="M210 166 C177 154 163 112 177 58 C194 74 206 100 210 132 Z"
              fill="url(#splash-coral-side)"
            />
            <path
              d="M210 166 C243 154 257 112 243 58 C226 74 214 100 210 132 Z"
              fill="url(#splash-coral-side)"
              opacity="0.85"
            />
            <path
              d="M210 168 C182 147 176 96 194 42 C202 58 207 80 210 102 C213 80 218 58 226 42 C244 96 238 147 210 168 Z"
              fill="url(#splash-coral-front)"
            />
            <path
              d="M202 132 C196 104 197 78 204 58 C206 82 208 104 209 126 Z"
              fill="white"
              opacity="0.28"
            />
            <path
              d="M210 102 C207 80 204 64 201 52"
              stroke="#8e271c"
              strokeOpacity="0.3"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </g>
        </g>

        {/* Парящие лепестки и искры */}
        <g className="splash-petal splash-petal-1">
          <path
            d="M67 67 C58 59 58 45 68 36 C79 44 81 59 72 68 Z"
            fill="url(#splash-pink-front)"
          />
        </g>
        <g className="splash-petal splash-petal-2">
          <path
            d="M352 114 C343 105 345 91 355 83 C365 92 368 106 358 116 Z"
            fill="url(#splash-coral-front)"
          />
        </g>
        <g className="splash-petal splash-petal-3">
          <path
            d="M150 34 C143 27 144 16 152 10 C160 17 162 28 155 36 Z"
            fill="url(#splash-gold-front)"
          />
        </g>
        <g className="splash-sparkle">
          <path d="M260 32l2.4 7.6L270 42l-7.6 2.4L260 52l-2.4-7.6L250 42l7.6-2.4Z" fill="#ffd28a" />
        </g>
        <g className="splash-sparkle splash-sparkle-2">
          <path d="M54 146l1.8 5.7L61.5 154l-5.7 1.8L54 161.5l-1.8-5.7L46.5 154l5.7-1.8Z" fill="#ffb39c" />
        </g>
        <g className="splash-sparkle splash-sparkle-3">
          <path d="M371 196l1.5 4.8 5.5 1.5-5.5 1.5-1.5 4.8-1.5-4.8-5.5-1.5 5.5-1.5Z" fill="#ffd28a" />
        </g>
      </svg>
    </div>
  );
}

export function SplashScreen() {
  const [phase, setPhase] = useState<"loading" | "leaving" | "done">("loading");
  const [progress, setProgress] = useState(0);

  const rafRef = useRef<number>(0);
  const finishTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const doneTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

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

    const mountedAt = performance.now();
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
        "fixed inset-0 z-[200] flex h-[100dvh] w-full flex-col items-center justify-between overflow-hidden bg-bg px-6 pb-[max(1.35rem,env(safe-area-inset-bottom))] pt-[max(1.5rem,env(safe-area-inset-top))] text-center",
        phase === "leaving"
          ? "pointer-events-none opacity-0 transition-opacity duration-[350ms] motion-reduce:transition-none"
          : "opacity-100",
      )}
    >
      <div
        aria-hidden="true"
        className="hero-glow pointer-events-none absolute inset-0"
      />
      <div
        aria-hidden="true"
        className="dot-grid pointer-events-none absolute inset-0 opacity-40"
      />

      <span className="sr-only">
        Загрузка сайта Lale, подождите несколько секунд
      </span>

      <div className="flex min-h-0 flex-1 flex-col items-center justify-center">
        <TulipsScene />

        <p className="mt-3 font-display text-[2.1rem] font-semibold leading-none tracking-[-0.05em] text-ink sm:mt-4 sm:text-5xl">
          lale<span className="text-accent">.</span>
        </p>
        <p className="mt-2.5 max-w-[17rem] text-pretty text-xs text-muted sm:max-w-none sm:text-sm">
          Турецкий, который остаётся в голове
        </p>
      </div>

      <div
        className="relative w-full max-w-64 shrink-0 sm:max-w-72"
        data-testid="splash-loading"
      >
        <div
          role="progressbar"
          aria-label="Загрузка"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
          data-testid="splash-progressbar"
          className="h-2 w-full overflow-hidden rounded-full border border-line/60 bg-surface-2/90 shadow-inner"
        >
          <div
            className="splash-progress-fill h-full rounded-full"
            style={{ width: `${progress}%` }}
          />
        </div>
        <div
          aria-hidden="true"
          className="mt-3 flex items-center justify-between text-[0.7rem] font-bold text-muted"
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
    </div>
  );
}
