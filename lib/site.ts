export const SITE_NAME = "Lale";
export const SITE_TITLE = "Lale — турецкий по карточкам, без зубрёжки";
export const SITE_DESCRIPTION =
  "Lale — бесплатный тренажёр турецкого языка: 84 карточки с переводом, примерами и озвучкой (включая животных и местоимения), грамматика турецкого (времена глаголов и падежи с озвучкой), интервальное повторение, словарь из 500 слов и азбука из 29 букв. Без регистрации, пять минут в день.";

const FALLBACK_SITE_URL = "http://localhost:3000";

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
  { href: "/#method", label: "Метод" },
  { href: "/#alphabet", label: "Азбука" },
  { href: "/#trainer", label: "Тренажёр" },
  { href: "/#grammar", label: "Грамматика" },
  { href: "/#vocab", label: "Топ-500" },
  { href: "/#faq", label: "Вопросы" },
  { href: "/#contact", label: "Контакты" },
] as const;
