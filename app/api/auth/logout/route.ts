import { apiJson, guardSameOrigin } from "@/lib/api-guard";
import { clearSessionCookie } from "@/lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const originGuard = guardSameOrigin(request);
  if (originGuard) return originGuard;

  await clearSessionCookie();
  return apiJson({ ok: true });
}
