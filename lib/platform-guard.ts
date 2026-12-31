import { redirect } from "next/navigation";

import { getCurrentSessionInfo, type CurrentSessionInfo } from "@/lib/session";

/**
 * Серверная защита страниц личного кабинета:
 * - без сессии → на /login с безопасным next;
 * - при истёкшем пробном/платном периоде → на /app/billing (кроме billing и profile).
 */
export async function requirePlatformPage(options: {
  next: string;
  allowExpired?: boolean;
}): Promise<CurrentSessionInfo> {
  const session = await getCurrentSessionInfo();

  if (!session) {
    redirect(`/login?next=${encodeURIComponent(options.next)}`);
  }

  if (!session.access.hasAccess && !options.allowExpired) {
    redirect("/app/billing?expired=1");
  }

  return session;
}
