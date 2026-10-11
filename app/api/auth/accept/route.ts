import { NextResponse } from "next/server";

/**
 * Invitation accept endpoint (legacy path). Invitations are handled by
 * /api/invitations/accept. Returns 410 Gone so stale links are explicit.
 */
export async function GET() {
  return NextResponse.json(
    { ok: false, message: "Use /api/invitations/accept?token=... instead." },
    { status: 410 }
  );
}

export { GET as POST };
