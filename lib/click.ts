import { createHash, timingSafeEqual } from "node:crypto";

import {
  cancelPayment,
  completePayment,
  getClickConfig,
  getPaymentById,
  isClickConfigured,
  type PaymentRecord,
} from "@/lib/billing-store";
import { MONTHLY_PRICE_UZS } from "@/lib/subscription";

export interface ClickResponse {
  status: number;
  body: Record<string, string | number>;
}

function md5(value: string): string {
  return createHash("md5").update(value, "utf8").digest("hex");
}

function safeEqualHex(a: string, b: string): boolean {
  const left = Buffer.from(a.toLowerCase(), "utf8");
  const right = Buffer.from(b.toLowerCase(), "utf8");
  return left.length === right.length && timingSafeEqual(left, right);
}

function toIntString(value: unknown): string {
  if (typeof value === "number" && Number.isFinite(value)) {
    return String(value);
  }
  if (typeof value === "string") {
    return value.trim();
  }
  return "";
}

export function deriveClickPrepareId(paymentId: string): number {
  const hex = createHash("sha256").update(paymentId).digest("hex").slice(0, 7);
  return parseInt(hex, 16) % 2_000_000_000 || 1;
}

export function computeClickSign(params: {
  clickTransId: string;
  serviceId: string;
  secretKey: string;
  merchantTransId: string;
  merchantPrepareId?: string;
  amount: string;
  action: string;
  signTime: string;
}): string {
  const base = `${params.clickTransId}${params.serviceId}${params.secretKey}${params.merchantTransId}`;
  const withPrepare =
    params.merchantPrepareId !== undefined
      ? `${base}${params.merchantPrepareId}`
      : base;
  return md5(`${withPrepare}${params.amount}${params.action}${params.signTime}`);
}

function buildResponse(
  clickTransId: string,
  merchantTransId: string,
  error: number,
  errorNote: string,
  merchantPrepareId?: number,
): ClickResponse {
  return {
    status: 200,
    body: {
      click_trans_id: Number(clickTransId) || 0,
      merchant_trans_id: merchantTransId,
      ...(merchantPrepareId !== undefined
        ? { merchant_prepare_id: merchantPrepareId }
        : {}),
      error,
      error_note: errorNote,
    },
  };
}

async function validateCommon(
  body: Record<string, unknown>,
  action: "0" | "1",
): Promise<
  | { error: ClickResponse }
  | { payment: PaymentRecord; clickTransId: string; prepareId: string }
> {
  const config = getClickConfig();
  const clickTransId = toIntString(body.click_trans_id);
  const serviceId = toIntString(body.service_id);
  const merchantTransId = toIntString(body.merchant_trans_id);
  const amount = toIntString(body.amount);
  const signTime = toIntString(body.sign_time);
  const signString = toIntString(body.sign_string);
  const merchantPrepareId =
    action === "1" ? toIntString(body.merchant_prepare_id) : undefined;

  if (!clickTransId || !merchantTransId || !signTime || !signString) {
    return {
      error: buildResponse(clickTransId, merchantTransId, -2, "Incorrect parameter"),
    };
  }

  if (serviceId !== config.serviceId) {
    return {
      error: buildResponse(clickTransId, merchantTransId, -3, "Action not found"),
    };
  }

  const expectedSign = computeClickSign({
    clickTransId,
    serviceId: config.serviceId,
    secretKey: config.secretKey,
    merchantTransId,
    merchantPrepareId,
    amount,
    action,
    signTime,
  });

  if (!safeEqualHex(expectedSign, signString)) {
    return {
      error: buildResponse(clickTransId, merchantTransId, -1, "SIGN CHECK FAILED!"),
    };
  }

  const numericAmount = Number(amount);
  if (!Number.isFinite(numericAmount) || Math.abs(numericAmount - MONTHLY_PRICE_UZS) > 0.01) {
    return {
      error: buildResponse(clickTransId, merchantTransId, -2, "Incorrect parameter amount"),
    };
  }

  const payment = await getPaymentById(merchantTransId);
  if (!payment || payment.provider !== "click") {
    return {
      error: buildResponse(clickTransId, merchantTransId, -5, "Order not found"),
    };
  }

  const prepareId = String(deriveClickPrepareId(payment.id));

  if (action === "1" && merchantPrepareId !== prepareId) {
    return {
      error: buildResponse(
        clickTransId,
        merchantTransId,
        -6,
        "Transaction not found",
      ),
    };
  }

  return { payment, clickTransId, prepareId };
}

export async function handleClickCallback(
  body: Record<string, unknown>,
): Promise<ClickResponse> {
  if (!isClickConfigured()) {
    return {
      status: 503,
      body: { error: -9, error_note: "Click payments are not configured" },
    };
  }

  const action = toIntString(body.action);

  try {
    if (action === "0") {
      const checked = await validateCommon(body, "0");
      if ("error" in checked) {
        return checked.error;
      }

      if (checked.payment.status === "paid") {
        return buildResponse(
          checked.clickTransId,
          checked.payment.id,
          -4,
          "Already paid",
        );
      }

      if (checked.payment.status === "cancelled") {
        return buildResponse(
          checked.clickTransId,
          checked.payment.id,
          -9,
          "Transaction cancelled",
        );
      }

      return buildResponse(
        checked.clickTransId,
        checked.payment.id,
        0,
        "Success",
        Number(checked.prepareId),
      );
    }

    if (action === "1") {
      const checked = await validateCommon(body, "1");
      if ("error" in checked) {
        return checked.error;
      }

      const clickError = body.error === undefined ? 0 : Number(body.error);

      if (clickError < 0) {
        await cancelPayment(checked.payment.id, Number.isFinite(clickError) ? clickError : null);
        return buildResponse(
          checked.clickTransId,
          checked.payment.id,
          0,
          "Cancelled",
          Number(checked.prepareId),
        );
      }

      if (checked.payment.status === "cancelled") {
        return buildResponse(
          checked.clickTransId,
          checked.payment.id,
          -8,
          "Transaction cancelled",
          Number(checked.prepareId),
        );
      }

      await completePayment(checked.payment.id);

      return buildResponse(
        checked.clickTransId,
        checked.payment.id,
        0,
        "Success",
        Number(checked.prepareId),
      );
    }

    return {
      status: 200,
      body: { error: -3, error_note: "Action not found" },
    };
  } catch (error) {
    console.error("[click] Ошибка обработки callback:", error);
    return {
      status: 500,
      body: { error: -10, error_note: "Internal server error" },
    };
  }
}
