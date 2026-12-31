import {
  apiJson,
  guardDatabaseConfigured,
  guardSameOrigin,
  requireApiUser,
} from "@/lib/api-guard";
import {
  completePayment,
  createPendingPayment,
  getPaidUntil,
  isPaymentsTestModeEnabled,
} from "@/lib/billing-store";
import { getSubscriptionAccess } from "@/lib/subscription";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const originGuard = guardSameOrigin(request);
  if (originGuard) return originGuard;

  const dbGuard = guardDatabaseConfigured();
  if (dbGuard) return dbGuard;

  const auth = await requireApiUser();
  if ("response" in auth) return auth.response;

  if (!isPaymentsTestModeEnabled()) {
    return apiJson(
      {
        ok: false,
        code: "TEST_MODE_DISABLED",
        error: "Тестовый режим оплаты выключен.",
      },
      403,
    );
  }

  try {
    const payment = await createPendingPayment({
      userId: auth.user.id,
      provider: "test",
    });
    await completePayment(payment.id);

    const now = Date.now();
    const paidUntil = await getPaidUntil(auth.user.id, now);
    const access = getSubscriptionAccess({
      trialEndsAt: auth.user.trialEndsAt,
      paidUntil,
      now,
    });

    return apiJson({
      ok: true,
      paymentId: payment.id,
      paidUntil,
      access,
    });
  } catch (error) {
    console.error("[payments/test-activate] Ошибка:", error);
    return apiJson(
      { ok: false, code: "INTERNAL_ERROR", error: "Не удалось выполнить тестовую активацию" },
      500,
    );
  }
}
