import { NextResponse } from "next/server";

/**
 * Webhook endpoint: not implemented (handled by /api/payments/webhook for
 * Stripe). Returns 501 so integrations never silently 404.
 */
export async function POST() {
  return NextResponse.json(
    { ok: false, message: "This webhook endpoint is not implemented. Use /api/payments/webhook for payment events." },
    { status: 501 }
  );
}
