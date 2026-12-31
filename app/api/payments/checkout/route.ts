import {
  apiJson,
  createGuardedRateLimiter,
  guardDatabaseConfigured,
  guardSameOrigin,
  readJsonBody,
  requireApiUser,
} from "@/lib/api-guard";
import {
  createPendingPayment,
  getClickConfig,
  getPaymeMerchantId,
  isClickConfigured,
  isPaymeConfigured,
} from "@/lib/billing-store";
import { buildPaymeCheckoutUrl } from "@/lib/payme";
import { MONTHLY_PRICE_UZS } from "@/lib/subscription";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const checkCheckoutRate = createGuardedRateLimiter({
  windowMs: 10 * 60 * 1_000,
  max: 30,
  prefix: "payments-checkout",
});

function getRequestOrigin(request: Request): string {
  const url = new URL(request.url);
  const proto =
    request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() || url.protocol.replace(":", "");
  const host =
    request.headers.get("x-forwarded-host")?.split(",")[0]?.trim() ||
    request.headers.get("host") ||
    url.host;
  const safeProto = proto === "https" ? "https" : "http";
  return `${safeProto}://${host}`;
}

function buildClickCheckoutUrl(input: {
  paymentId: string;
  returnUrl: string;
}): string {
  const { serviceId, merchantId } = getClickConfig();
  const params = new URLSearchParams({
    service_id: serviceId,
    merchant_id: merchantId,
    amount: String(MONTHLY_PRICE_UZS),
    transaction_param: input.paymentId,
    return_url: input.returnUrl,
  });
  return `https://my.click.uz/services/pay?${params.toString()}`;
}

export async function POST(request: Request) {
  const originGuard = guardSameOrigin(request);
  if (originGuard) return originGuard;

  const dbGuard = guardDatabaseConfigured();
  if (dbGuard) return dbGuard;

  const auth = await requireApiUser();
  if ("response" in auth) return auth.response;

  const rateGuard = checkCheckoutRate(request, auth.user.id);
  if (rateGuard) return rateGuard;

  const parsed = await readJsonBody(request, 16_000);
  if ("response" in parsed) return parsed.response;

  const provider =
    typeof parsed.body === "object" &&
    parsed.body !== null &&
    (parsed.body as { provider?: unknown }).provider === "click"
      ? "click"
      : "payme";

  if (provider === "payme" && !isPaymeConfigured()) {
    return apiJson(
      {
        ok: false,
        code: "PAYME_NOT_CONFIGURED",
        error:
          "Оплата через Payme пока не подключена владельцем сайта. Добавьте PAYME_MERCHANT_ID и PAYME_SECRET_KEY в настройки сервера.",
      },
      503,
    );
  }

  if (provider === "click" && !isClickConfigured()) {
    return apiJson(
      {
        ok: false,
        code: "CLICK_NOT_CONFIGURED",
        error: "Оплата через Click пока не подключена владельцем сайта.",
      },
      503,
    );
  }

  try {
    const payment = await createPendingPayment({
      userId: auth.user.id,
      provider,
    });
    const origin = getRequestOrigin(request);
    const callbackUrl = `${origin}/app/billing?paid=1&order=${encodeURIComponent(payment.id)}`;

    const url =
      provider === "payme"
        ? buildPaymeCheckoutUrl({
            merchantId: getPaymeMerchantId(),
            orderId: payment.id,
            callbackUrl,
          })
        : buildClickCheckoutUrl({ paymentId: payment.id, returnUrl: callbackUrl });

    return apiJson({ ok: true, url, paymentId: payment.id }, 201);
  } catch (error) {
    console.error("[payments/checkout] Ошибка создания счёта:", error);
    return apiJson(
      {
        ok: false,
        code: "INTERNAL_ERROR",
        error: "Не удалось создать счёт на оплату. Попробуйте ещё раз.",
      },
      500,
    );
  }
}
