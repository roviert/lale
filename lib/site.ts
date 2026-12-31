export const SITE_NAME = "Lale";
export const SITE_TITLE = "Lale — турецкий по карточкам, без зубрёжки";
export const SITE_DESCRIPTION =
  "Lale — платформа для изучения турецкого языка: 84 карточки с переводом, примерами и озвучкой, грамматика (времена и падежи с озвучкой), словарь из 500 слов и азбука из 29 букв. Личный аккаунт, очки XP и сохранение прогресса. 2 месяца бесплатно, затем 79 000 сум в месяц.";

const FALLBACK_SITE_URL = "http://localhost:3000";

export const OG_IMAGE = {
  url: "/og.png",
  width: 1200,
  height: 630,
  alt: "Lale — турецкий, который остаётся в голове",
  type: "image/png",
} as const;

/**
 * openGraph для конкретной страницы. Next.js заменяет объект openGraph из
 * root layout целиком, поэтому картинка и базовые поля должны быть здесь —
 * иначе страница остаётся без og:image.
 */
export function pageOpenGraph(url: string) {
  return {
    type: "website" as const,
    locale: "ru_RU",
    siteName: SITE_NAME,
    url,
    images: [{ ...OG_IMAGE }],
  };
}

export function getSiteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim();

  if (!raw) {
    return FALLBACK_SITE_URL;
  }

  try {
    return new URL(raw).origin;
  } catch {
    return FALLBACK_SITE_URL;
  }
}

export const NAV_LINKS = [
  { href: "/#alphabet", label: "Азбука" },
  { href: "/#grammar", label: "Грамматика" },
  { href: "/#vocab", label: "Топ-500" },
  { href: "/#trainer", label: "Тренажёр" },
  { href: "/pricing", label: "Тарифы" },
  { href: "/#faq", label: "Вопросы" },
  { href: "/#contact", label: "Контакты" },
] as const;
