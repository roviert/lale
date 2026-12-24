export const CONTACT_TOPICS = [
  { value: "trainer", label: "Вопрос по тренажёру" },
  { value: "content", label: "Опечатка или перевод" },
  { value: "idea", label: "Идея или сотрудничество" },
  { value: "other", label: "Другое" },
] as const;

export type ContactTopic = (typeof CONTACT_TOPICS)[number]["value"];

export type ContactField = "name" | "email" | "topic" | "message" | "consent";

export type ContactFieldErrors = Partial<
  Record<ContactField | "form", string>
>;

export interface ContactData {
  name: string;
  email: string;
  topic: ContactTopic;
  message: string;
  consent: true;
  website: string;
  startedAt: number;
}

export type ContactValidationResult =
  | { ok: true; data: ContactData }
  | { ok: false; errors: ContactFieldErrors };

export const CONTACT_LIMITS = {
  nameMin: 2,
  nameMax: 80,
  emailMax: 254,
  messageMin: 10,
  messageMax: 2000,
} as const;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readString(source: Record<string, unknown>, key: string): string {
  const value = source[key];
  return typeof value === "string" ? value.trim() : "";
}

export function isContactTopic(value: string): value is ContactTopic {
  return CONTACT_TOPICS.some((topic) => topic.value === value);
}

export function getContactTopicLabel(topic: ContactTopic): string {
  return (
    CONTACT_TOPICS.find((item) => item.value === topic)?.label ?? "Сообщение"
  );
}

export function validateContactInput(raw: unknown): ContactValidationResult {
  if (!isRecord(raw)) {
    return {
      ok: false,
      errors: { form: "Не удалось прочитать форму. Обновите страницу." },
    };
  }

  const name = readString(raw, "name");
  const email = readString(raw, "email");
  const topicValue = readString(raw, "topic");
  const message = readString(raw, "message");
  const website = readString(raw, "website");
  const consent = raw.consent === true;
  const startedAt =
    typeof raw.startedAt === "number" && Number.isFinite(raw.startedAt)
      ? raw.startedAt
      : 0;
  const errors: ContactFieldErrors = {};

  if (name.length < CONTACT_LIMITS.nameMin) {
    errors.name = "Как к вам обращаться? Минимум 2 символа.";
  } else if (name.length > CONTACT_LIMITS.nameMax) {
    errors.name = "Имя получилось слишком длинным — до 80 символов.";
  }

  if (!EMAIL_PATTERN.test(email) || email.length > CONTACT_LIMITS.emailMax) {
    errors.email = "Проверьте адрес почты — кажется, в нём опечатка.";
  }

  if (!isContactTopic(topicValue)) {
    errors.topic = "Выберите тему сообщения.";
  }

  if (message.length < CONTACT_LIMITS.messageMin) {
    errors.message = "Расскажите чуть подробнее — минимум 10 символов.";
  } else if (message.length > CONTACT_LIMITS.messageMax) {
    errors.message = "Сообщение слишком длинное — до 2000 символов.";
  }

  if (!consent) {
    errors.consent = "Нужно согласие на обработку данных, чтобы мы могли ответить.";
  }

  if (!isContactTopic(topicValue) || Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    data: {
      name,
      email,
      topic: topicValue,
      message,
      consent: true,
      website,
      startedAt,
    },
  };
}

export function validateContactField<K extends ContactField>(
  field: K,
  raw: unknown,
): { ok: true } | { ok: false; error: string } {
  const result = validateContactInput(raw);

  if (result.ok) {
    return { ok: true };
  }

  const error = result.errors[field];

  return error ? { ok: false, error } : { ok: true };
}
