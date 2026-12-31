import { z } from "zod";

import {
  apiJson,
  createGuardedRateLimiter,
  guardDatabaseConfigured,
  guardSameOrigin,
  readJsonBody,
  requireApiUser,
} from "@/lib/api-guard";
import { changePasswordSchema, formatZodError } from "@/lib/auth-shared";
import {
  deleteSessionsForUser,
  findStoredUserById,
  hashPassword,
  updateUserName,
  updateUserPasswordHash,
  verifyPassword,
} from "@/lib/store";
import { getCurrentSessionToken } from "@/lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const checkProfileRate = createGuardedRateLimiter({
  windowMs: 10 * 60 * 1_000,
  max: 20,
  prefix: "profile-update",
});

const nameSchema = z
  .string()
  .trim()
  .min(2, "Имя должно быть от 2 символов")
  .max(60, "Имя должно быть не длиннее 60 символов");

export async function POST(request: Request) {
  const originGuard = guardSameOrigin(request);
  if (originGuard) return originGuard;

  const dbGuard = guardDatabaseConfigured();
  if (dbGuard) return dbGuard;

  const auth = await requireApiUser();
  if ("response" in auth) return auth.response;

  const rateGuard = checkProfileRate(request, auth.user.id);
  if (rateGuard) return rateGuard;

  const parsed = await readJsonBody(request, 16_000);
  if ("response" in parsed) return parsed.response;

  const body = parsed.body;
  const action =
    typeof body === "object" && body !== null
      ? (body as { action?: unknown }).action
      : undefined;

  try {
    if (action === "name") {
      const rawName =
        typeof body === "object" && body !== null
          ? (body as { name?: unknown }).name
          : undefined;
      const validation = nameSchema.safeParse(rawName);
      if (!validation.success) {
        return apiJson(
          {
            ok: false,
            code: "VALIDATION_ERROR",
            error: formatZodError(validation.error),
          },
          422,
        );
      }

      const updated = await updateUserName(auth.user.id, validation.data);
      return apiJson({ ok: true, user: updated });
    }

    if (action === "password") {
      const validation = changePasswordSchema.safeParse(body);
      if (!validation.success) {
        return apiJson(
          {
            ok: false,
            code: "VALIDATION_ERROR",
            error: formatZodError(validation.error),
          },
          422,
        );
      }

      const stored = await findStoredUserById(auth.user.id);
      if (!stored) {
        return apiJson({ ok: false, code: "UNAUTHORIZED", error: "Войдите заново" }, 401);
      }

      const matches = await verifyPassword(
        validation.data.currentPassword,
        stored.passwordHash,
      );
      if (!matches) {
        return apiJson(
          {
            ok: false,
            code: "WRONG_PASSWORD",
            error: "Текущий пароль указан неверно",
          },
          400,
        );
      }

      const newHash = await hashPassword(validation.data.newPassword);
      await updateUserPasswordHash(stored.id, newHash);

      // Завершаем остальные сессии на других устройствах, текущую оставляем.
      const currentToken = await getCurrentSessionToken();
      await deleteSessionsForUser(stored.id, currentToken ?? undefined);

      return apiJson({
        ok: true,
        message: "Пароль обновлён. Сессии на других устройствах завершены.",
      });
    }

    return apiJson(
      { ok: false, code: "INVALID_ACTION", error: "Неизвестное действие" },
      422,
    );
  } catch (error) {
    console.error("[profile] Ошибка обновления профиля:", error);
    return apiJson(
      { ok: false, code: "INTERNAL_ERROR", error: "Не удалось сохранить изменения" },
      500,
    );
  }
}
