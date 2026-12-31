import { NextResponse } from "next/server";

import { handleClickCallback } from "@/lib/click";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  let body: Record<string, unknown> = {};
  const contentType = request.headers.get("content-type") ?? "";

  try {
    if (contentType.includes("application/json")) {
      const parsed: unknown = await request.json();
      if (typeof parsed === "object" && parsed !== null && !Array.isArray(parsed)) {
        body = parsed as Record<string, unknown>;
      }
    } else {
      const form = await request.formData();
      for (const [key, value] of form.entries()) {
        if (typeof value === "string") {
          body[key] = value;
        }
      }
    }
  } catch {
    return NextResponse.json(
      { error: -2, error_note: "Incorrect parameter" },
      { status: 400 },
    );
  }

  const result = await handleClickCallback(body);
  return NextResponse.json(result.body, {
    status: result.status,
    headers: { "Cache-Control": "no-store, max-age=0" },
  });
}
