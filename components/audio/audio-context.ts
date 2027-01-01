"use client";

import { createContext, useContext } from "react";

export type AudioPlaybackStatus = "idle" | "loading" | "playing" | "error";

export interface AudioRequest {
  /** Уникальный ключ записи на странице, например `vocab-word-1`. */
  key: string;
  /** URL готового MP3-файла; если его нет, сразу используется Web Speech API. */
  src?: string;
  /** Турецкий текст — запасной вариант для Web Speech API. */
  text: string;
}

export interface AudioContextValue {
  activeKey: string | null;
  status: AudioPlaybackStatus;
  toggle: (request: AudioRequest) => void;
  stop: () => void;
}

export const AudioContext = createContext<AudioContextValue | null>(null);

export function useAudio(): AudioContextValue {
  const context = useContext(AudioContext);

  if (!context) {
    throw new Error("useAudio должен использоваться внутри AudioProvider");
  }

  return context;
}
