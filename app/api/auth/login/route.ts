import { hashSync } from "bcryptjs";

import {
  apiJson,
  createGuardedRateLimiter,
  guardDatabaseConfigured,
  guardSameOrigin,
  readJsonBody,
} from "@/lib/api-guard";
import { formatZodError, loginSchema } from "@/lib/auth-shared";
import { getPaidUntil } from "@/lib/billing-store";
import { getSubscriptionAccess } from "@/lib/subscription";
import {
  awardDailyLoginXp,
  createSession,
  findStoredUserByEmail,
  verifyPassword,
} from "@/lib/store";
import { setSessionCookie } from "@/lib/session";
import { getLevelInfo } from "@/lib/xp";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const checkLoginIpRate = createGuardedRateLimiter({
  windowMs: 10 * 60 * 1_000,
  max: 30,
  prefix: "auth-login-ip",
});

const checkLoginAccountRate = createGuardedRateLimiter({
  windowMs: 10 * 60 * 1_000,
  max: 10,
  prefix: "auth-login-account",
});

let dummyHash: string | null = null;
function getDummyHash(): string {
  if (!dummyHash) {
    dummyHash = hashSync("lale-timing-equalizer", 10);
  }
  return dummyHash;
}

export async function POST(request: Request) {
  const originGuard = guardSameOrigin(request);
  if (originGuard) return originGuard;

  const dbGuard = guardDatabaseConfigured();
  if (dbGuard) return dbGuard;

  const ipRateGuard = checkLoginIpRate(request);
  if (ipRateGuard) return ipRateGuard;

  const parsedBody = await readJsonBody(request, 16_000);
  if ("response" in parsedBody) return parsedBody.response;

  const validation = loginSchema.safeParse(parsedBody.body);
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

  const { email, password } = validation.data;

  const accountRateGuard = checkLoginAccountRate(request, email);
  if (accountRateGuard) return accountRateGuard;

  try {
    const stored = await findStoredUserByEmail(email);
    const passwordMatches = await verifyPassword(
      password,
      stored?.passwordHash ?? getDummyHash(),
    );

    if (!stored || !passwordMatches) {
      return apiJson(
        {
          ok: false,
          code: "INVALID_CREDENTIALS",
          error: "Неверный e-mail или пароль",
        },
        401,
      );
    }

    const session = await createSession(stored.id);
    await setSessionCookie(session.token, session.expiresAt);

    const { xp } = await awardDailyLoginXp(stored.id);
    const { passwordHash: _ignored, ...publicUser } = stored;
    void _ignored;
    const user = { ...publicUser, xp };
    const now = Date.now();
    const paidUntil = await getPaidUntil(user.id, now);
    const access = getSubscriptionAccess({
      trialEndsAt: user.trialEndsAt,
      paidUntil,
      now,
    });

    return apiJson({
      ok: true,
      user,
      access,
      levelInfo: getLevelInfo(xp),
    });
  } catch (error) {
    console.error("[auth/login] Ошибка входа:", error);
    return apiJson(
      {
        ok: false,
        code: "INTERNAL_ERROR",
        error: "Не удалось войти. Попробуйте ещё раз чуть позже.",
      },
      500,
    );
  }
}
