import { NextResponse } from "next/server";

import { isDatabaseConfigured } from "@/lib/db";
import { getClientIp, createRateLimiter } from "@/lib/rateLimit";
import { getCurrentUser } from "@/lib/session";
import type { PublicUser } from "@/lib/auth-shared";

export function apiJson(
  body: Record<string, unknown>,
  status = 200,
): NextResponse {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store, max-age=0" },
  });
}

/** Защита от CSRF для cookie-аутентификации: Origin (если передан) обязан совпадать с Host. */
export function isSameOriginRequest(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) {
    return true;
  }

  try {
    const originHost = new URL(origin).host;
    const forwardedHost = request.headers
      .get("x-forwarded-host")
      ?.split(",")[0]
      ?.trim();
    const expectedHost = forwardedHost || request.headers.get("host");
    return Boolean(expectedHost && originHost === expectedHost);
  } catch {
    return false;
  }
}

export function guardSameOrigin(request: Request): NextResponse | null {
  if (!isSameOriginRequest(request)) {
    return apiJson(
      { ok: false, code: "FORBIDDEN_ORIGIN", error: "Запрос с чужого домена запрещён" },
      403,
    );
  }
  return null;
}

export function guardDatabaseConfigured(): NextResponse | null {
  if (!isDatabaseConfigured()) {
    return apiJson(
      {
        ok: false,
        code: "DATABASE_NOT_CONFIGURED",
        error:
          "База данных ещё не подключена владельцем сайта. Регистрация заработает сразу после добавления DATABASE_URL в настройках хостинга.",
      },
      503,
    );
  }
  return null;
}

export function createGuardedRateLimiter(options: {
  windowMs: number;
  max: number;
  prefix: string;
}) {
  const limiter = createRateLimiter({
    windowMs: options.windowMs,
    max: options.max,
  });

  return function checkRateLimit(
    request: Request,
    extraKey = "",
  ): NextResponse | null {
    const key = `${options.prefix}:${getClientIp(request)}${extraKey ? `:${extraKey}` : ""}`;
    if (!limiter(key)) {
      return apiJson(
        {
          ok: false,
          code: "RATE_LIMITED",
          error: "Слишком много попыток. Подождите несколько минут и попробуйте снова.",
        },
        429,
      );
    }
    return null;
  };
}

export async function requireApiUser(): Promise<
  { user: PublicUser } | { response: NextResponse }
> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      response: apiJson(
        { ok: false, code: "UNAUTHORIZED", error: "Войдите в аккаунт" },
        401,
      ),
    };
  }
  return { user };
}

export async function readJsonBody(
  request: Request,
  maxBytes = 256_000,
): Promise<{ body: unknown } | { response: NextResponse }> {
  const contentLength = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(contentLength) && contentLength > maxBytes) {
    return {
      response: apiJson(
        { ok: false, code: "PAYLOAD_TOO_LARGE", error: "Слишком большой запрос" },
        413,
      ),
    };
  }

  try {
    const text = await request.text();
    if (text.length > maxBytes) {
      return {
        response: apiJson(
          { ok: false, code: "PAYLOAD_TOO_LARGE", error: "Слишком большой запрос" },
          413,
        ),
      };
    }
    return { body: JSON.parse(text) as unknown };
  } catch {
    return {
      response: apiJson(
        { ok: false, code: "INVALID_JSON", error: "Некорректный формат запроса" },
        400,
      ),
    };
  }
}
