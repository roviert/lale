import { apiJson } from "@/lib/api-guard";
import { getCurrentSessionInfo } from "@/lib/session";
import { getLevelInfo } from "@/lib/xp";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const info = await getCurrentSessionInfo();

  if (!info) {
    return apiJson({
      ok: true,
      user: null,
      access: null,
      levelInfo: getLevelInfo(0),
    });
  }

  return apiJson({
    ok: true,
    user: info.user,
    access: info.access,
    paidUntil: info.paidUntil,
    levelInfo: getLevelInfo(info.user.xp),
  });
}
