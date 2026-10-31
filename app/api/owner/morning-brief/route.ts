import { NextResponse } from "next/server";

/** Owner morning-brief API — not implemented. Returns 501. */
export async function GET() {
  return NextResponse.json(
    { ok: false, message: "Morning brief API is not implemented." },
    { status: 501 }
  );
}
