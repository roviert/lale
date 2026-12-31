import { timingSafeEqual } from "node:crypto";

import {
  attachExternalTransaction,
  cancelPayment,
  completePayment,
  getPaymentByExternalId,
  getPaymentById,
  getPaymeMerchantId,
  getPaymeSecretKey,
  isPaymeConfigured,
  type PaymentRecord,
} from "@/lib/billing-store";
import {
  MONTHLY_PRICE_TIYIN,
  UZS_ISO_NUMERIC,
} from "@/lib/subscription";

export const PAYME_ERROR_CODES = {
  PARSE_ERROR: -32700,
  INVALID_REQUEST: -32600,
  METHOD_NOT_FOUND: -32601,
  INVALID_PARAMS: -32602,
  UNAUTHORIZED: -32504,
  SYSTEM_ERROR: -32400,
  WRONG_AMOUNT: -31001,
  TRANSACTION_NOT_FOUND: -31003,
  CANNOT_PERFORM: -31008,
  ACCOUNT_NOT_FOUND: -31050,
} as const;

interface LocalizedMessage {
  ru: string;
  uz: string;
  en: string;
}

function localized(ru: string, uz: string, en: string): LocalizedMessage {
  return { ru, uz, en };
}

export interface JsonRpcResponse {
  status: number;
  body: {
    jsonrpc: "2.0";
    id: string | number | null;
    result?: unknown;
    error?: {
      code: number;
      message: string | LocalizedMessage;
      data?: string;
    };
  };
}

function rpcError(
  id: string | number | null,
  code: number,
  message: LocalizedMessage | string,
  options: { status?: number; data?: string } = {},
): JsonRpcResponse {
  return {
    status: options.status ?? 200,
    body: {
      jsonrpc: "2.0",
      id,
      error: {
        code,
        message,
        ...(options.data ? { data: options.data } : {}),
      },
    },
  };
}

function rpcResult(
  id: string | number | null,
  result: unknown,
): JsonRpcResponse {
  return { status: 200, body: { jsonrpc: "2.0", id, result } };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function verifyPaymeAuthorization(authHeader: string | null): boolean {
  const secret = getPaymeSecretKey();
  if (!authHeader || !secret) {
    return false;
  }

  const trimmed = authHeader.trim();
  if (!trimmed.toLowerCase().startsWith("basic ")) {
    return false;
  }

  const token = trimmed.slice(6).trim();
  let decoded = "";
  try {
    decoded = Buffer.from(token, "base64").toString("utf8");
  } catch {
    return false;
  }

  const colonIndex = decoded.indexOf(":");
  if (colonIndex <= 0) {
    return false;
  }

  const login = decoded.slice(0, colonIndex);
  const password = decoded.slice(colonIndex + 1);
  const expectedPassword = Buffer.from(secret, "utf8");
  const actualPassword = Buffer.from(password, "utf8");

  const passwordMatches =
    expectedPassword.length === actualPassword.length &&
    timingSafeEqual(expectedPassword, actualPassword);

  return (login === "Paycom" || login === getPaymeMerchantId()) && passwordMatches;
}

export function buildPaymeCheckoutUrl(input: {
  merchantId: string;
  orderId: string;
  callbackUrl?: string;
  language?: string;
}): string {
  const baseUrl = (
    process.env.PAYME_CHECKOUT_BASE_URL?.trim() || "https://checkout.paycom.uz"
  ).replace(/\/+$/, "");

  const pairs = [
    `m=${input.merchantId}`,
    `ac.order_id=${input.orderId}`,
    `a=${MONTHLY_PRICE_TIYIN}`,
    `c=${input.callbackUrl ?? ""}`,
    `l=${input.language ?? "ru"}`,
  ];
  const encoded = Buffer.from(pairs.join(";"), "utf8").toString("base64");

  return `${baseUrl}/${encoded}`;
}

export function decodePaymeCheckoutParams(urlOrPath: string): Record<string, string> {
  const path = urlOrPath.startsWith("http")
    ? new URL(urlOrPath).pathname.slice(1)
    : urlOrPath.replace(/^\/+/, "");
  const decoded = Buffer.from(path, "base64").toString("utf8");
  const result: Record<string, string> = {};

  for (const part of decoded.split(";")) {
    const eq = part.indexOf("=");
    if (eq > 0) {
      result[part.slice(0, eq)] = part.slice(eq + 1);
    }
  }

  return result;
}

function paymeStateOf(payment: PaymentRecord): {
  create_time: number;
  perform_time: number;
  cancel_time: number;
  transaction: string;
  state: number;
} {
  const state =
    payment.externalState !== null
      ? payment.externalState
      : payment.status === "paid"
        ? 2
        : payment.status === "cancelled"
          ? -1
          : 1;

  return {
    create_time: payment.providerTime ?? payment.createdAt,
    perform_time:
      payment.performTime ?? (state === 2 ? payment.updatedAt : 0),
    cancel_time:
      payment.cancelTime ?? (state < 0 ? payment.updatedAt : 0),
    transaction: payment.externalId ?? "",
    state,
  };
}

function extractOrderId(params: Record<string, unknown>): string | null {
  const account = isRecord(params.account) ? params.account : null;
  const raw = account?.order_id;
  if (typeof raw !== "string" && typeof raw !== "number") {
    return null;
  }
  const value = String(raw).trim();
  return value.length > 0 && value.length <= 100 ? value : null;
}

export async function handlePaymeRpc(
  payload: unknown,
  authHeader: string | null,
): Promise<JsonRpcResponse> {
  if (!isRecord(payload)) {
    return rpcError(null, PAYME_ERROR_CODES.INVALID_REQUEST, "Invalid JSON-RPC request", {
      status: 400,
    });
  }

  const rawId = payload.id;
  const id: string | number | null =
    typeof rawId === "string" || typeof rawId === "number" || rawId === null
      ? rawId
      : null;

  const method = typeof payload.method === "string" ? payload.method : "";
  const params = isRecord(payload.params) ? payload.params : null;

  if (!isPaymeConfigured()) {
    return rpcError(
      id,
      PAYME_ERROR_CODES.SYSTEM_ERROR,
      localized(
        "Платёжная система Payme временно не настроена",
        "Payme to‘lov tizimi vaqtincha sozlanmagan",
        "Payme payment system is not configured",
      ),
      { status: 503 },
    );
  }

  if (!verifyPaymeAuthorization(authHeader)) {
    return rpcError(
      id,
      PAYME_ERROR_CODES.UNAUTHORIZED,
      localized(
        "Ошибка авторизации платёжной системы",
        "To‘lov tizimi autentifikatsiyasi xatosi",
        "Payment authorization failed",
      ),
      { status: 401 },
    );
  }

  if (!method || !params) {
    return rpcError(id, PAYME_ERROR_CODES.INVALID_PARAMS, "Invalid params");
  }

  try {
    switch (method) {
      case "CheckPerformTransaction": {
        const orderId = extractOrderId(params);
        if (!orderId) {
          return rpcError(
            id,
            PAYME_ERROR_CODES.ACCOUNT_NOT_FOUND,
            localized(
              "Не указан заказ для оплаты",
              "To‘lov uchun buyurtma ko‘rsatilmagan",
              "Order id is missing",
            ),
            { data: "order_id" },
          );
        }

        const amount = Number(params.amount);
        if (!Number.isFinite(amount) || amount !== MONTHLY_PRICE_TIYIN) {
          return rpcError(
            id,
            PAYME_ERROR_CODES.WRONG_AMOUNT,
            localized(
              `Неверная сумма. Стоимость подписки — 79 000 сум (${MONTHLY_PRICE_TIYIN} тийин).`,
              "Noto‘g‘ri summa. Obuna narxi — 79 000 so‘m.",
              "Incorrect amount. Subscription costs 79,000 UZS.",
            ),
          );
        }

        const payment = await getPaymentById(orderId);
        if (!payment || payment.provider !== "payme") {
          return rpcError(
            id,
            PAYME_ERROR_CODES.ACCOUNT_NOT_FOUND,
            localized(
              "Заказ не найден",
              "Buyurtma topilmadi",
              "Order not found",
            ),
            { data: "order_id" },
          );
        }

        if (payment.status !== "pending") {
          return rpcError(
            id,
            PAYME_ERROR_CODES.ACCOUNT_NOT_FOUND,
            localized(
              payment.status === "paid"
                ? "Этот заказ уже оплачен"
                : "Заказ отменён",
              "Buyurtma allaqachon to‘langan yoki bekor qilingan",
              "Order already paid or cancelled",
            ),
            { data: "order_id" },
          );
        }

        return rpcResult(id, { allow: true });
      }

      case "CreateTransaction": {
        const orderId = extractOrderId(params);
        const txId = typeof params.id === "string" ? params.id.trim() : "";
        const time = typeof params.time === "number" ? params.time : Date.now();
        const amount = Number(params.amount);

        if (!orderId || !txId) {
          return rpcError(id, PAYME_ERROR_CODES.INVALID_PARAMS, "Missing id or order_id");
        }

        const existing = await getPaymentByExternalId("payme", txId);
        if (existing) {
          return rpcResult(id, paymeStateOf(existing));
        }

        if (amount !== MONTHLY_PRICE_TIYIN) {
          return rpcError(
            id,
            PAYME_ERROR_CODES.WRONG_AMOUNT,
            localized("Неверная сумма", "Noto‘g‘ri summa", "Incorrect amount"),
          );
        }

        const order = await getPaymentById(orderId);
        if (!order || order.provider !== "payme" || order.status !== "pending") {
          return rpcError(
            id,
            PAYME_ERROR_CODES.ACCOUNT_NOT_FOUND,
            localized(
              "Заказ не найден или недоступен для оплаты",
              "Buyurtma topilmadi yoki to‘lov uchun mavjud emas",
              "Order not found or not payable",
            ),
            { data: "order_id" },
          );
        }

        const attached = await attachExternalTransaction(
          order.id,
          txId,
          Number.isFinite(time) ? time : Date.now(),
        );
        if (!attached || attached.status !== "pending") {
          return rpcError(
            id,
            PAYME_ERROR_CODES.CANNOT_PERFORM,
            localized(
              "Не удалось создать транзакцию",
              "Tranzaksiyani yaratib bo‘lmadi",
              "Cannot create transaction",
            ),
          );
        }

        return rpcResult(id, paymeStateOf(attached));
      }

      case "PerformTransaction": {
        const txId = typeof params.id === "string" ? params.id.trim() : "";
        if (!txId) {
          return rpcError(id, PAYME_ERROR_CODES.INVALID_PARAMS, "Missing transaction id");
        }

        const payment = await getPaymentByExternalId("payme", txId);
        if (!payment) {
          return rpcError(
            id,
            PAYME_ERROR_CODES.TRANSACTION_NOT_FOUND,
            localized(
              "Транзакция не найдена",
              "Tranzaksiya topilmadi",
              "Transaction not found",
            ),
          );
        }

        if (payment.status === "paid") {
          return rpcResult(id, paymeStateOf(payment));
        }

        if (payment.status === "cancelled") {
          return rpcError(
            id,
            PAYME_ERROR_CODES.CANNOT_PERFORM,
            localized(
              "Транзакция отменена — операцию выполнить нельзя",
              "Tranzaksiya bekor qilingan — amalni bajarib bo‘lmaydi",
              "Transaction cancelled — cannot perform",
            ),
          );
        }

        const updated = await completePayment(payment.id);
        if (!updated || updated.status !== "paid") {
          return rpcError(
            id,
            PAYME_ERROR_CODES.CANNOT_PERFORM,
            localized(
              "Не удалось завершить платёж",
              "To‘lovni yakunlab bo‘lmadi",
              "Unable to complete payment",
            ),
          );
        }

        return rpcResult(id, paymeStateOf(updated));
      }

      case "CancelTransaction": {
        const txId = typeof params.id === "string" ? params.id.trim() : "";
        const reason =
          typeof params.reason === "number" && Number.isFinite(params.reason)
            ? params.reason
            : null;

        if (!txId) {
          return rpcError(id, PAYME_ERROR_CODES.INVALID_PARAMS, "Missing transaction id");
        }

        const payment = await getPaymentByExternalId("payme", txId);
        if (!payment) {
          return rpcError(
            id,
            PAYME_ERROR_CODES.TRANSACTION_NOT_FOUND,
            localized(
              "Транзакция не найдена",
              "Tranzaksiya topilmadi",
              "Transaction not found",
            ),
          );
        }

        const updated = await cancelPayment(payment.id, reason);
        if (!updated) {
          return rpcError(
            id,
            PAYME_ERROR_CODES.CANNOT_PERFORM,
            localized("Не удалось отменить платёж", "To‘lovni bekor qilib bo‘lmadi", "Cannot cancel"),
          );
        }

        return rpcResult(id, paymeStateOf(updated));
      }

      case "CheckTransaction": {
        const txId = typeof params.id === "string" ? params.id.trim() : "";
        if (!txId) {
          return rpcError(id, PAYME_ERROR_CODES.INVALID_PARAMS, "Missing transaction id");
        }

        const payment = await getPaymentByExternalId("payme", txId);
        if (!payment) {
          return rpcError(
            id,
            PAYME_ERROR_CODES.TRANSACTION_NOT_FOUND,
            localized("Транзакция не найдена", "Tranzaksiya topilmadi", "Not found"),
          );
        }

        return rpcResult(id, paymeStateOf(payment));
      }

      default:
        return rpcError(id, PAYME_ERROR_CODES.METHOD_NOT_FOUND, "Method not found");
    }
  } catch (error) {
    console.error("[payme] Ошибка обработки RPC:", error);
    return rpcError(
      id,
      PAYME_ERROR_CODES.SYSTEM_ERROR,
      localized(
        "Внутренняя ошибка сервера",
        "Server ichki xatosi",
        "Internal server error",
      ),
    );
  }
}

export function getPaymeCurrencyCode(): number {
  return UZS_ISO_NUMERIC;
}
