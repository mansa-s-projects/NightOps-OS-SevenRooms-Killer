import { NextResponse } from "next/server";

/** Commander API — not implemented. Returns 501. */
export async function GET() {
  return NextResponse.json(
    { ok: false, message: "Commander API is not implemented." },
    { status: 501 }
  );
}

export { GET as POST };
