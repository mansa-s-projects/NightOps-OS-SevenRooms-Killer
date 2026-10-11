import { NextResponse } from "next/server";

/** Owner overview API — not implemented. Returns 501. */
export async function GET() {
  return NextResponse.json(
    { ok: false, message: "Owner overview API is not implemented." },
    { status: 501 }
  );
}
