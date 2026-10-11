import { NextResponse } from "next/server";

/** Owner venue-comparison API — not implemented. Returns 501. */
export async function GET() {
  return NextResponse.json(
    { ok: false, message: "Venue comparison API is not implemented." },
    { status: 501 }
  );
}
