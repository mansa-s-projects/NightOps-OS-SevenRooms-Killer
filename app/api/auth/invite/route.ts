import { NextResponse } from "next/server";

/**
 * Invitation invite endpoint (legacy path). Invitations are handled by
 * /api/invitations/create. Returns 410 Gone so stale links are explicit.
 */
export async function POST() {
  return NextResponse.json(
    { ok: false, message: "Use /api/invitations/create instead." },
    { status: 410 }
  );
}

export async function GET() {
  return NextResponse.json(
    { ok: false, message: "Use /api/invitations/create instead." },
    { status: 410 }
  );
}
