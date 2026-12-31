import { NextResponse } from "next/server";

import { handlePaymeRpc, PAYME_ERROR_CODES } from "@/lib/payme";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  let payload: unknown = null;

  try {
    const text = await request.text();
    if (text.length > 64_000) {
      return NextResponse.json(
        {
          jsonrpc: "2.0",
          id: null,
          error: { code: PAYME_ERROR_CODES.INVALID_REQUEST, message: "Payload too large" },
        },
        { status: 413 },
      );
    }
    payload = JSON.parse(text) as unknown;
  } catch {
    return NextResponse.json(
      {
        jsonrpc: "2.0",
        id: null,
        error: { code: PAYME_ERROR_CODES.PARSE_ERROR, message: "Parse error" },
      },
      { status: 200, headers: { "Cache-Control": "no-store" } },
    );
  }

  const result = await handlePaymeRpc(
    payload,
    request.headers.get("authorization"),
  );

  return NextResponse.json(result.body, {
    status: result.status,
    headers: { "Cache-Control": "no-store, max-age=0" },
  });
}
