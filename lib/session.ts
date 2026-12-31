import { cookies, headers } from "next/headers";

import {
  SESSION_COOKIE_NAME,
  SESSION_DURATION_MS,
  type PublicUser,
} from "@/lib/auth-shared";
import { getDatabaseKind, isDatabaseConfigured } from "@/lib/db";
import {
  getUserBySessionToken,
  deleteSession,
} from "@/lib/store";
import {
  getPaidUntil,
} from "@/lib/billing-store";
import {
  getSubscriptionAccess,
  type SubscriptionAccess,
} from "@/lib/subscription";

export async function getCurrentSessionToken(): Promise<string | null> {
  const store = await cookies();
  return store.get(SESSION_COOKIE_NAME)?.value ?? null;
}

export async function getCurrentUser(): Promise<PublicUser | null> {
  if (!isDatabaseConfigured()) {
    return null;
  }

  try {
    const token = await getCurrentSessionToken();
    if (!token) {
      return null;
    }

    const session = await getUserBySessionToken(token);
    return session?.user ?? null;
  } catch (error) {
    console.error("[auth] Не удалось проверить сессию:", error);
    return null;
  }
}

export interface CurrentSessionInfo {
  user: PublicUser;
  access: SubscriptionAccess;
  paidUntil: number | null;
}

export async function getCurrentSessionInfo(): Promise<CurrentSessionInfo | null> {
  const user = await getCurrentUser();
  if (!user) {
    return null;
  }

  try {
    const now = Date.now();
    const paidUntil = await getPaidUntil(user.id, now);
    return {
      user,
      paidUntil,
      access: getSubscriptionAccess({ trialEndsAt: user.trialEndsAt, paidUntil, now }),
    };
  } catch (error) {
    console.error("[auth] Не удалось загрузить подписку пользователя:", error);
    return null;
  }
}

export async function isSecureRequest(): Promise<boolean> {
  const headerList = await headers();
  const forwardedProto = headerList.get("x-forwarded-proto")?.split(",")[0]?.trim();
  return (
    forwardedProto === "https" ||
    process.env.AUTH_COOKIE_SECURE === "1"
  );
}

export async function setSessionCookie(
  token: string,
  expiresAt: number,
): Promise<void> {
  const store = await cookies();
  const secure = await isSecureRequest();

  store.set({
    name: SESSION_COOKIE_NAME,
    value: token,
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/",
    maxAge: Math.max(1, Math.floor((expiresAt - Date.now()) / 1_000)),
  });
}

export async function clearSessionCookie(): Promise<void> {
  const token = await getCurrentSessionToken();
  if (token && isDatabaseConfigured()) {
    try {
      await deleteSession(token);
    } catch (error) {
      console.error("[auth] Не удалось удалить сессию на сервере:", error);
    }
  }

  const store = await cookies();
  const secure = await isSecureRequest();
  store.set({
    name: SESSION_COOKIE_NAME,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/",
    maxAge: 0,
  });
}

export function getDatabaseStatusLabel(): string {
  if (!isDatabaseConfigured()) {
    return "not-configured";
  }
  return getDatabaseKind();
}

export function getSessionMaxAgeSeconds(): number {
  return Math.floor(SESSION_DURATION_MS / 1_000);
}
