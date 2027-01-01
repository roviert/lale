"use client";

import { useAudio } from "@/components/audio/audio-context";
import { VolumeIcon, VolumeXIcon } from "@/components/ui/Icons";
import { cn } from "@/lib/cn";

interface SpeakButtonProps {
  /** Уникальный ключ записи на странице. */
  audioKey: string;
  /** URL готового MP3; если не задан, используется Web Speech API. */
  src?: string;
  /** Турецкий текст для запасной озвучки через Web Speech API. */
  text: string;
  /** Что озвучиваем — для aria-label: «слово «çay»». */
  label: string;
  variant?: "icon" | "pill";
  size?: "sm" | "md" | "lg";
  /** Текст на кнопке-пилюле в обычном состоянии. */
  pillLabel?: string;
  /** Текст на кнопке-пилюле во время воспроизведения. */
  pillActiveLabel?: string;
  testId?: string;
  className?: string;
}

const ICON_SIZE_CLASSES = {
  sm: "h-9 w-9",
  md: "h-10 w-10",
  lg: "h-11 w-11",
} as const;

const ICON_GLYPH_CLASSES = {
  sm: "h-4 w-4",
  md: "h-[1.1rem] w-[1.1rem]",
  lg: "h-5 w-5",
} as const;

export function SpeakButton({
  audioKey,
  src,
  text,
  label,
  variant = "icon",
  size = "md",
  pillLabel = "Прослушать",
  pillActiveLabel = "Остановить",
  testId,
  className,
}: SpeakButtonProps) {
  const { activeKey, status, toggle } = useAudio();
  const state = activeKey === audioKey ? status : "idle";
  const isActive = state === "playing" || state === "loading";
  const isError = state === "error";
  const ariaLabel = isActive
    ? `Остановить озвучку: ${label}`
    : `Озвучить: ${label}`;

  return (
    <button
      type="button"
      onClick={() => toggle({ key: audioKey, src, text })}
      aria-label={ariaLabel}
      title={ariaLabel}
      data-testid={testId}
      data-audio-key={audioKey}
      data-audio-state={state}
      className={cn(
        "inline-flex shrink-0 items-center justify-center gap-2 rounded-full border font-bold transition-all active:scale-95",
        variant === "icon"
          ? ICON_SIZE_CLASSES[size]
          : "h-10 px-4 text-xs sm:h-11 sm:px-5 sm:text-sm",
        isActive
          ? "border-accent bg-accent text-on-accent shadow-soft"
          : isError
            ? "border-accent/55 bg-accent-soft text-accent"
            : variant === "pill"
              ? "border-line-strong bg-surface text-ink hover:border-accent hover:bg-accent-soft hover:text-accent"
              : "border-line bg-bg/60 text-ink-soft hover:border-accent/55 hover:bg-accent-soft hover:text-accent",
        className,
      )}
    >
      {state === "loading" ? (
        <span
          aria-hidden="true"
          className="h-3.5 w-3.5 rounded-full border-2 border-current border-t-transparent motion-safe:animate-spin"
        />
      ) : state === "playing" ? (
        <span
          aria-hidden="true"
          className="flex h-4 items-end gap-[2px]"
        >
          <span className="audio-bar h-2 w-[2.5px] rounded-full bg-current" />
          <span className="audio-bar h-3.5 w-[2.5px] rounded-full bg-current [animation-delay:120ms]" />
          <span className="audio-bar h-2.5 w-[2.5px] rounded-full bg-current [animation-delay:240ms]" />
        </span>
      ) : isError ? (
        <VolumeXIcon className={ICON_GLYPH_CLASSES[size]} />
      ) : (
        <VolumeIcon className={ICON_GLYPH_CLASSES[size]} />
      )}

      {variant === "pill" ? (
        <span>{isActive ? pillActiveLabel : pillLabel}</span>
      ) : null}
    </button>
  );
}
