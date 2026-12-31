import {
  apiJson,
  createGuardedRateLimiter,
  guardDatabaseConfigured,
  guardSameOrigin,
  readJsonBody,
  requireApiUser,
} from "@/lib/api-guard";
import { getPaidUntil } from "@/lib/billing-store";
import { getSubscriptionAccess } from "@/lib/subscription";
import {
  awardDailyLoginXp,
  loadProgress,
  resetUserProgress,
  syncProgressAndAwardXp,
} from "@/lib/store";
import { getLevelInfo } from "@/lib/xp";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const checkProgressRate = createGuardedRateLimiter({
  windowMs: 10 * 60 * 1_000,
  max: 600,
  prefix: "progress-sync",
});

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export async function GET() {
  const dbGuard = guardDatabaseConfigured();
  if (dbGuard) return dbGuard;

  const auth = await requireApiUser();
  if ("response" in auth) return auth.response;

  try {
    const { xp } = await awardDailyLoginXp(auth.user.id);
    const progress = await loadProgress(auth.user.id);
    const now = Date.now();
    const paidUntil = await getPaidUntil(auth.user.id, now);
    const access = getSubscriptionAccess({
      trialEndsAt: auth.user.trialEndsAt,
      paidUntil,
      now,
    });

    return apiJson({
      ok: true,
      progress,
      xp,
      levelInfo: getLevelInfo(xp),
      access,
    });
  } catch (error) {
    console.error("[progress] Ошибка загрузки прогресса:", error);
    return apiJson(
      { ok: false, code: "INTERNAL_ERROR", error: "Не удалось загрузить прогресс" },
      500,
    );
  }
}

export async function POST(request: Request) {
  const originGuard = guardSameOrigin(request);
  if (originGuard) return originGuard;

  const dbGuard = guardDatabaseConfigured();
  if (dbGuard) return dbGuard;

  const auth = await requireApiUser();
  if ("response" in auth) return auth.response;

  const rateGuard = checkProgressRate(request, auth.user.id);
  if (rateGuard) return rateGuard;

  const parsed = await readJsonBody(request, 512_000);
  if ("response" in parsed) return parsed.response;

  if (!isRecord(parsed.body)) {
    return apiJson(
      { ok: false, code: "VALIDATION_ERROR", error: "Ожидается объект прогресса" },
      422,
    );
  }

  try {
    const now = Date.now();
    await awardDailyLoginXp(auth.user.id, now);
    const paidUntil = await getPaidUntil(auth.user.id, now);
    const access = getSubscriptionAccess({
      trialEndsAt: auth.user.trialEndsAt,
      paidUntil,
      now,
    });

    const result = await syncProgressAndAwardXp(
      auth.user.id,
      {
        trainer: parsed.body.trainer,
        vocab: parsed.body.vocab,
        grammar: parsed.body.grammar,
        removedVocabIds: parsed.body.removedVocabIds,
      },
      { now, allowXp: access.hasAccess },
    );

    return apiJson({
      ok: true,
      progress: result.progress,
      xp: result.xp,
      awardedXp: result.awardedXp,
      levelInfo: result.levelInfo,
      access,
    });
  } catch (error) {
    console.error("[progress] Ошибка синхронизации:", error);
    return apiJson(
      {
        ok: false,
        code: "INTERNAL_ERROR",
        error: "Не удалось сохранить прогресс на сервере",
      },
      500,
    );
  }
}

export async function DELETE(request: Request) {
  const originGuard = guardSameOrigin(request);
  if (originGuard) return originGuard;

  const dbGuard = guardDatabaseConfigured();
  if (dbGuard) return dbGuard;

  const auth = await requireApiUser();
  if ("response" in auth) return auth.response;

  const parsed = await readJsonBody(request, 16_000);
  if ("response" in parsed) return parsed.response;

  const scope =
    isRecord(parsed.body) &&
    (parsed.body.scope === "trainer" ||
      parsed.body.scope === "vocab" ||
      parsed.body.scope === "all")
      ? parsed.body.scope
      : null;

  if (!scope) {
    return apiJson(
      { ok: false, code: "VALIDATION_ERROR", error: "Неверный scope сброса" },
      422,
    );
  }

  try {
    const progress = await resetUserProgress(auth.user.id, scope);
    return apiJson({ ok: true, progress });
  } catch (error) {
    console.error("[progress] Ошибка сброса:", error);
    return apiJson(
      { ok: false, code: "INTERNAL_ERROR", error: "Не удалось сбросить прогресс" },
      500,
    );
  }
}
