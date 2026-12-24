export const WEEKDAYS_SHORT = [
  "вс",
  "пн",
  "вт",
  "ср",
  "чт",
  "пт",
  "сб",
] as const;

export function dateKey(timestamp: number): string {
  const date = new Date(timestamp);
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${date.getFullYear()}-${month}-${day}`;
}

export function addDays(timestamp: number, days: number): number {
  const date = new Date(timestamp);
  date.setDate(date.getDate() + days);

  return date.getTime();
}

export interface RecentDay {
  key: string;
  label: string;
  isToday: boolean;
}

export function getRecentDays(count: number, now: number): RecentDay[] {
  const today = new Date(now);
  const base = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate(),
    12,
    0,
    0,
    0,
  );
  const days: RecentDay[] = [];

  for (let offset = count - 1; offset >= 0; offset -= 1) {
    const date = new Date(base);
    date.setDate(base.getDate() - offset);
    const timestamp = date.getTime();

    days.push({
      key: dateKey(timestamp),
      label: WEEKDAYS_SHORT[date.getDay()] ?? "",
      isToday: offset === 0,
    });
  }

  return days;
}
