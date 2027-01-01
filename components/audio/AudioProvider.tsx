"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import {
  AudioContext,
  type AudioContextValue,
  type AudioPlaybackStatus,
  type AudioRequest,
} from "@/components/audio/audio-context";
import { CloseIcon, VolumeXIcon } from "@/components/ui/Icons";
import { getTurkishVoice } from "@/lib/speech";

const PLAYBACK_ERROR_MESSAGE =
  "Не удалось включить озвучку. Проверьте громкость и попробуйте ещё раз.";
const ERROR_VISIBLE_MS = 8_000;

function clearAudioElement(audio: HTMLAudioElement): void {
  audio.onplaying = null;
  audio.onended = null;
  audio.onerror = null;
  audio.pause();
  audio.removeAttribute("src");
  audio.load();
}

export function AudioProvider({ children }: { children: ReactNode }) {
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [status, setStatus] = useState<AudioPlaybackStatus>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const requestIdRef = useRef(0);
  const errorTimerRef = useRef<number | null>(null);

  const clearErrorTimer = useCallback(() => {
    if (errorTimerRef.current !== null) {
      window.clearTimeout(errorTimerRef.current);
      errorTimerRef.current = null;
    }
  }, []);

  const clearError = useCallback(() => {
    clearErrorTimer();
    setErrorMessage(null);
  }, [clearErrorTimer]);

  const showError = useCallback(
    (message: string) => {
      clearErrorTimer();
      setErrorMessage(message);
      errorTimerRef.current = window.setTimeout(() => {
        errorTimerRef.current = null;
        setErrorMessage(null);
      }, ERROR_VISIBLE_MS);
    },
    [clearErrorTimer],
  );

  const stop = useCallback(() => {
    requestIdRef.current += 1;

    if (audioRef.current) {
      clearAudioElement(audioRef.current);
      audioRef.current = null;
    }

    if (
      typeof window !== "undefined" &&
      typeof window.speechSynthesis !== "undefined"
    ) {
      window.speechSynthesis.cancel();
    }

    utteranceRef.current = null;
    setActiveKey(null);
    setStatus("idle");
  }, []);

  const playFallback = useCallback(
    async (request: AudioRequest, token: number) => {
      const synth =
        typeof window !== "undefined" && typeof window.speechSynthesis !== "undefined"
          ? window.speechSynthesis
          : null;

      if (
        !synth ||
        typeof SpeechSynthesisUtterance === "undefined"
      ) {
        if (requestIdRef.current !== token) {
          return;
        }
        setStatus("error");
        showError(PLAYBACK_ERROR_MESSAGE);
        return;
      }

      const voice = await getTurkishVoice();

      if (requestIdRef.current !== token) {
        return;
      }

      if (!voice) {
        setStatus("error");
        showError(PLAYBACK_ERROR_MESSAGE);
        return;
      }

      const utterance = new SpeechSynthesisUtterance(request.text);
      utterance.lang = voice.lang || "tr-TR";
      utterance.voice = voice;
      utterance.rate = 0.9;
      utterance.pitch = 1;
      utteranceRef.current = utterance;

      utterance.onstart = () => {
        if (requestIdRef.current === token) {
          setStatus("playing");
        }
      };

      utterance.onend = () => {
        if (requestIdRef.current !== token) {
          return;
        }
        utteranceRef.current = null;
        setActiveKey(null);
        setStatus("idle");
      };

      utterance.onerror = (event) => {
        if (requestIdRef.current !== token) {
          return;
        }
        // cancel() и новая реплика вызывают эти события — это не ошибка для пользователя.
        if (event.error === "canceled" || event.error === "interrupted") {
          return;
        }
        utteranceRef.current = null;
        setStatus("error");
        showError(PLAYBACK_ERROR_MESSAGE);
      };

      synth.cancel();
      synth.speak(utterance);
    },
    [showError],
  );

  const toggle = useCallback(
    (request: AudioRequest) => {
      const isSameActive =
        activeKey === request.key &&
        (status === "playing" || status === "loading");

      requestIdRef.current += 1;
      const token = requestIdRef.current;

      // Одновременно звучит только одна запись: останавливаем предыдущую.
      if (audioRef.current) {
        clearAudioElement(audioRef.current);
        audioRef.current = null;
      }
      if (
        typeof window !== "undefined" &&
        typeof window.speechSynthesis !== "undefined"
      ) {
        window.speechSynthesis.cancel();
      }
      utteranceRef.current = null;
      clearError();

      if (isSameActive) {
        setActiveKey(null);
        setStatus("idle");
        return;
      }

      setActiveKey(request.key);
      setStatus("loading");

      if (!request.src || typeof window === "undefined" || typeof window.Audio !== "function") {
        void playFallback(request, token);
        return;
      }

      const audio = new window.Audio();
      audio.preload = "auto";
      audio.src = request.src;
      audioRef.current = audio;

      const isCurrent = () =>
        requestIdRef.current === token && audioRef.current === audio;

      audio.onplaying = () => {
        if (isCurrent()) {
          setStatus("playing");
        }
      };

      audio.onended = () => {
        if (!isCurrent()) {
          return;
        }
        audioRef.current = null;
        setActiveKey(null);
        setStatus("idle");
      };

      audio.onerror = () => {
        if (!isCurrent()) {
          return;
        }
        audioRef.current = null;
        void playFallback(request, token);
      };

      const playPromise = audio.play();

      if (playPromise) {
        playPromise.catch(() => {
          if (!isCurrent()) {
            return;
          }
          audioRef.current = null;
          void playFallback(request, token);
        });
      }
    },
    [activeKey, status, clearError, playFallback],
  );

  useEffect(() => {
    return () => {
      requestIdRef.current += 1;

      if (audioRef.current) {
        const audio = audioRef.current;
        audio.onplaying = null;
        audio.onended = null;
        audio.onerror = null;
        audio.pause();
        audio.removeAttribute("src");
        audioRef.current = null;
      }

      if (
        typeof window !== "undefined" &&
        typeof window.speechSynthesis !== "undefined"
      ) {
        window.speechSynthesis.cancel();
      }

      if (errorTimerRef.current !== null) {
        window.clearTimeout(errorTimerRef.current);
        errorTimerRef.current = null;
      }
    };
  }, []);

  const value = useMemo<AudioContextValue>(
    () => ({ activeKey, status, toggle, stop }),
    [activeKey, status, toggle, stop],
  );

  return (
    <AudioContext.Provider value={value}>
      {children}
      {errorMessage ? (
        <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[70] flex justify-center px-4">
          <div
            role="alert"
            data-testid="audio-error"
            className="animate-card-enter pointer-events-auto flex max-w-md items-start gap-3 rounded-2xl border border-line-strong bg-surface px-4 py-3 text-sm font-semibold text-ink shadow-soft"
          >
            <VolumeXIcon className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
            <p className="min-w-0 flex-1 leading-snug">{errorMessage}</p>
            <button
              type="button"
              onClick={clearError}
              aria-label="Закрыть уведомление об озвучке"
              className="-mr-1 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface-2 hover:text-ink"
            >
              <CloseIcon className="h-4 w-4" />
            </button>
          </div>
        </div>
      ) : null}
    </AudioContext.Provider>
  );
}
