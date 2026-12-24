import { NextResponse } from "next/server";

import {
  ContactDeliveryError,
  deliverContact,
} from "@/lib/contact-delivery";
import { validateContactInput } from "@/lib/contact";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 12_000;
const MIN_FILL_TIME_MS = 1_200;
const MAX_FORM_AGE_MS = 24 * 60 * 60 * 1_000;
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1_000;
const RATE_LIMIT_MAX = 5;
const RATE_LIMIT_MAX_KEYS = 1_000;

const rateBuckets = new Map<string, number[]>();

function json(
  body: Record<string, unknown>,
  status: number,
  headers?: Record<string, string>,
): NextResponse {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store", ...headers },
  });
}

function getClientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  const firstForwarded = forwarded?.split(",")[0]?.trim();
  const realIp = request.headers.get("x-real-ip")?.trim();

  return firstForwarded || realIp || "local";
}

function consumeRateLimit(
  key: string,
  now: number,
): { allowed: true } | { allowed: false; retryAfterSeconds: number } {
  const windowStart = now - RATE_LIMIT_WINDOW_MS;

  for (const [bucketKey, timestamps] of rateBuckets) {
    const fresh = timestamps.filter((timestamp) => timestamp > windowStart);

    if (fresh.length === 0) {
      rateBuckets.delete(bucketKey);
    } else if (fresh.length !== timestamps.length) {
      rateBuckets.set(bucketKey, fresh);
    }
  }

  if (rateBuckets.size >= RATE_LIMIT_MAX_KEYS) {
    const oldestKey = rateBuckets.keys().next().value;
    if (oldestKey !== undefined) {
      rateBuckets.delete(oldestKey);
    }
  }

  const timestamps = rateBuckets.get(key) ?? [];

  if (timestamps.length >= RATE_LIMIT_MAX) {
    const oldest = timestamps[0] ?? now;
    return {
      allowed: false,
      retryAfterSeconds: Math.max(
        1,
        Math.ceil((oldest + RATE_LIMIT_WINDOW_MS - now) / 1_000),
      ),
    };
  }

  rateBuckets.set(key, [...timestamps, now]);
  return { allowed: true };
}

export async function POST(request: Request): Promise<NextResponse> {
  const now = Date.now();
  const declaredLength = Number(request.headers.get("content-length"));

  if (Number.isFinite(declaredLength) && declaredLength > MAX_BODY_BYTES) {
    return json(
      {
        ok: false,
        code: "PAYLOAD_TOO_LARGE",
        message: "Сообщение слишком большое. Сократите текст и попробуйте снова.",
      },
      413,
    );
  }

  const contentType = request.headers.get("content-type")?.toLowerCase() ?? "";

  if (!contentType.includes("application/json")) {
    return json(
      {
        ok: false,
        code: "UNSUPPORTED_MEDIA_TYPE",
        message: "Ожидается JSON. Обновите страницу и попробуйте снова.",
      },
      415,
    );
  }

  let raw: unknown;

  try {
    raw = await request.json();
  } catch {
    return json(
      {
        ok: false,
        code: "INVALID_JSON",
        message: "Не удалось прочитать данные формы. Обновите страницу.",
      },
      400,
    );
  }

  const validation = validateContactInput(raw);

  if (!validation.ok) {
    return json(
      {
        ok: false,
        code: "VALIDATION_ERROR",
        message: "Проверьте выделенные поля.",
        errors: validation.errors,
      },
      422,
    );
  }

  const data = validation.data;

  // Honeypot: скрытое поле заполняют только боты. Отвечаем как обычно.
  if (data.website.length > 0) {
    return json({ ok: true, delivery: "accepted" }, 200);
  }

  const elapsed = now - data.startedAt;

  if (elapsed < MIN_FILL_TIME_MS) {
    return json(
      {
        ok: false,
        code: "TOO_FAST",
        message: "Слишком быстрая отправка. Проверьте текст и попробуйте ещё раз.",
      },
      400,
    );
  }

  if (elapsed > MAX_FORM_AGE_MS) {
    return json(
      {
        ok: false,
        code: "FORM_EXPIRED",
        message: "Форма устарела. Обновите страницу и отправьте сообщение снова.",
      },
      400,
    );
  }

  const limit = consumeRateLimit(getClientKey(request), now);

  if (!limit.allowed) {
    return json(
      {
        ok: false,
        code: "RATE_LIMITED",
        message:
          "Слишком много сообщений подряд. Попробуйте чуть позже или напишите нам напрямую.",
      },
      429,
      { "Retry-After": String(limit.retryAfterSeconds) },
    );
  }

  try {
    const delivery = await deliverContact(data, now);
    return json({ ok: true, delivery }, 200);
  } catch (error) {
    if (error instanceof ContactDeliveryError) {
      if (error.code === "NOT_CONFIGURED") {
        return json(
          {
            ok: false,
            code: "DELIVERY_NOT_CONFIGURED",
            message:
              "Форма пока не подключена к доставке. Сообщение не отправлено — попробуйте позже.",
          },
          503,
        );
      }

      if (error.code === "STORAGE_ERROR") {
        return json(
          {
            ok: false,
            code: "STORAGE_ERROR",
            message:
              "Не удалось сохранить сообщение. Попробуйте ещё раз через минуту.",
          },
          500,
        );
      }

      return json(
        {
          ok: false,
          code: "DELIVERY_FAILED",
          message:
            "Сервис доставки сейчас не отвечает. Попробуйте ещё раз чуть позже.",
        },
        502,
      );
    }

    console.error(
      `[contact] Непредвиденная ошибка: ${error instanceof Error ? error.name : "unknown"}`,
    );
    return json(
      {
        ok: false,
        code: "INTERNAL_ERROR",
        message: "Что-то пошло не так. Попробуйте ещё раз чуть позже.",
      },
      500,
    );
  }
}
