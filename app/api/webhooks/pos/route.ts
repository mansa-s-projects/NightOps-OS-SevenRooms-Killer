import { NextResponse } from "next/server";

/** POS webhook — not implemented. Returns 501 so callers don't silently 404. */
export async function POST() {
  return NextResponse.json(
    { ok: false, message: "POS webhook is not implemented." },
    { status: 501 }
  );
}
