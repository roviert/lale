import { addDays, dateKey } from "@/lib/date";
import type { IntervalPreview } from "@/lib/srs";

const TIME_FORMATTER = new Intl.DateTimeFormat("ru-RU", {
  hour: "2-digit",
  minute: "2-digit",
});

const DATE_FORMATTER = new Intl.DateTimeFormat("ru-RU", {
  day: "numeric",
  month: "long",
});

export function pluralizeRu(
  count: number,
  forms: readonly [string, string, string],
): string {
  const mod100 = Math.abs(count) % 100;
  const mod10 = mod100 % 10;

  if (mod100 >= 11 && mod100 <= 14) {
    return forms[2];
  }

  if (mod10 === 1) {
    return forms[0];
  }

  if (mod10 >= 2 && mod10 <= 4) {
    return forms[1];
  }

  return forms[2];
}

export function formatDaysShort(days: number): string {
  return `${days} ${pluralizeRu(days, ["день", "дня", "дней"])}`;
}

export function formatIntervalShort(interval: IntervalPreview): string {
  if (interval.unit === "minutes") {
    return `${interval.value} мин`;
  }

  return formatDaysShort(interval.value);
}

export function formatNextDue(timestamp: number, now: number): string {
  if (timestamp <= now) {
    return "уже сейчас";
  }

  const dueKey = dateKey(timestamp);
  const time = TIME_FORMATTER.format(timestamp);

  if (dueKey === dateKey(now)) {
    return `сегодня в ${time}`;
  }

  if (dueKey === dateKey(addDays(now, 1))) {
    return `завтра в ${time}`;
  }

  return `${DATE_FORMATTER.format(timestamp)} в ${time}`;
}

export function formatDuration(seconds: number): string {
  if (seconds < 60) {
    return `${Math.max(1, Math.round(seconds))} сек`;
  }

  const minutes = Math.floor(seconds / 60);
  const rest = Math.round(seconds % 60);

  return rest > 0 ? `${minutes} мин ${rest} сек` : `${minutes} мин`;
}
