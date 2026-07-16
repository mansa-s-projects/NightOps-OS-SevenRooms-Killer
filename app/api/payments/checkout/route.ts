import { NextRequest, NextResponse } from "next/server";
import { createCheckoutSession, isStripeConfigured } from "@/lib/payments/stripe";
import { getRateLimitKey, checkRateLimit } from "@/lib/api-helpers";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const key = getRateLimitKey(req);
  if (!checkRateLimit(key, 20, 60_000)) {
    return NextResponse.json({ error: "Rate limit exceeded." }, { status: 429 });
  }

  if (!isStripeConfigured()) {
    return NextResponse.json({ error: "Payments are not configured." }, { status: 503 });
  }

  let body: { amount?: unknown; currency?: unknown; description?: unknown; customerEmail?: unknown; metadata?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const amount = Number(body.amount);
  if (!Number.isFinite(amount) || amount <= 0) {
    return NextResponse.json({ error: "A positive numeric amount is required." }, { status: 400 });
  }

  try {
    const session = await createCheckoutSession({
      amount,
      currency: typeof body.currency === "string" ? body.currency : "aed",
      description: typeof body.description === "string" ? body.description : undefined,
      customerEmail: typeof body.customerEmail === "string" ? body.customerEmail : undefined,
      metadata:
        body.metadata && typeof body.metadata === "object"
          ? (body.metadata as Record<string, string>)
          : undefined,
    });
    return NextResponse.json({ url: session.url, id: session.id });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Checkout failed.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
