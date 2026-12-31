import {
  apiJson,
  createGuardedRateLimiter,
  guardDatabaseConfigured,
  guardSameOrigin,
  readJsonBody,
} from "@/lib/api-guard";
import { getPaidUntil } from "@/lib/billing-store";
import {
  formatZodError,
  registerSchema,
} from "@/lib/auth-shared";
import { isDatabaseConfigured } from "@/lib/db";
import {
  getSubscriptionAccess,
} from "@/lib/subscription";
import {
  EmailAlreadyExistsError,
  awardDailyLoginXp,
  createSession,
  createUser,
  hashPassword,
} from "@/lib/store";
import { setSessionCookie } from "@/lib/session";
import { getLevelInfo } from "@/lib/xp";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const checkRegisterRate = createGuardedRateLimiter({
  windowMs: 10 * 60 * 1_000,
  max: 15,
  prefix: "auth-register",
});

export async function POST(request: Request) {
  const originGuard = guardSameOrigin(request);
  if (originGuard) return originGuard;

  const dbGuard = guardDatabaseConfigured();
  if (dbGuard) return dbGuard;

  const rateGuard = checkRegisterRate(request);
  if (rateGuard) return rateGuard;

  const parsedBody = await readJsonBody(request, 16_000);
  if ("response" in parsedBody) return parsedBody.response;

  const validation = registerSchema.safeParse(parsedBody.body);
  if (!validation.success) {
    return apiJson(
      {
        ok: false,
        code: "VALIDATION_ERROR",
        error: formatZodError(validation.error),
        fieldErrors: validation.error.flatten().fieldErrors,
      },
      422,
    );
  }

  const { name, email, password } = validation.data;

  try {
    const passwordHash = await hashPassword(password);
    const user = await createUser({ email, name, passwordHash });
    const session = await createSession(user.id);
    await setSessionCookie(session.token, session.expiresAt);

    const { xp } = await awardDailyLoginXp(user.id);
    const freshUser = { ...user, xp };
    const now = Date.now();
    const paidUntil = await getPaidUntil(user.id, now);
    const access = getSubscriptionAccess({
      trialEndsAt: freshUser.trialEndsAt,
      paidUntil,
      now,
    });

    return apiJson(
      {
        ok: true,
        user: freshUser,
        access,
        levelInfo: getLevelInfo(xp),
      },
      201,
    );
  } catch (error) {
    if (error instanceof EmailAlreadyExistsError) {
      return apiJson(
        {
          ok: false,
          code: "EMAIL_EXISTS",
          error: "Этот e-mail уже зарегистрирован. Попробуйте войти.",
        },
        409,
      );
    }

    console.error("[auth/register] Ошибка регистрации:", error);
    return apiJson(
      {
        ok: false,
        code: isDatabaseConfigured() ? "INTERNAL_ERROR" : "DATABASE_NOT_CONFIGURED",
        error: "Не удалось создать аккаунт. Попробуйте ещё раз чуть позже.",
      },
      500,
    );
  }
}
