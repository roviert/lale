import { z } from "zod";

export const SESSION_COOKIE_NAME = "lale_session";
export const SESSION_DURATION_MS = 30 * 24 * 60 * 60 * 1000;

export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 128;

const emailSchema = z
  .string({ error: "Введите e-mail" })
  .trim()
  .toLowerCase()
  .max(254, "Слишком длинный e-mail")
  .pipe(z.email("Введите корректный e-mail, например name@example.com"));

const passwordSchema = z
  .string({ error: "Введите пароль" })
  .min(PASSWORD_MIN_LENGTH, "Пароль должен быть не короче 8 символов")
  .max(PASSWORD_MAX_LENGTH, "Пароль слишком длинный — максимум 128 символов")
  .refine((value) => /[a-zA-Zа-яА-ЯёЁ]/.test(value), "Пароль должен содержать хотя бы одну букву")
  .refine((value) => /\d/.test(value), "Пароль должен содержать хотя бы одну цифру");

export const registerSchema = z.object({
  name: z
    .string({ error: "Введите имя" })
    .trim()
    .min(2, "Имя должно быть от 2 символов")
    .max(60, "Имя должно быть не длиннее 60 символов"),
  email: emailSchema,
  password: passwordSchema,
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z
    .string({ error: "Введите пароль" })
    .min(1, "Введите пароль")
    .max(PASSWORD_MAX_LENGTH, "Неверный e-mail или пароль"),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Введите текущий пароль").max(PASSWORD_MAX_LENGTH),
  newPassword: passwordSchema,
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;

export function formatZodError(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Проверьте введённые данные";
}

/**
 * Защита от open redirect: принимает только локальные пути, начинающиеся
 * с одного «/», без обратных слешей и управляющих символов.
 */
export function sanitizeNextPath(
  candidate: string | null | undefined,
  fallback = "/app",
): string {
  if (!candidate || typeof candidate !== "string") {
    return fallback;
  }

  const value = candidate.trim();

  if (
    !value.startsWith("/") ||
    value.startsWith("//") ||
    value.includes("\\") ||
    /[\u0000-\u001f]/.test(value)
  ) {
    return fallback;
  }

  try {
    const parsed = new URL(value, "https://lale.local");
    if (parsed.origin !== "https://lale.local") {
      return fallback;
    }
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return fallback;
  }
}

export interface PublicUser {
  id: string;
  email: string;
  name: string;
  role: "user" | "admin";
  xp: number;
  trialEndsAt: number;
  createdAt: number;
}
