import { NextRequest, NextResponse } from "next/server";
import { createCheckoutSession, isStripeConfigured, recordPayment } from "@/lib/payments/stripe";
import { getRateLimitKey, checkRateLimit } from "@/lib/api-helpers";
import { createServiceRoleClient } from "@/lib/supabase/serviceRole";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const key = getRateLimitKey(req);
  if (!checkRateLimit(key, 20, 60_000)) {
    return NextResponse.json({ error: "Rate limit exceeded." }, { status: 429 });
  }

  if (!isStripeConfigured()) {
    return NextResponse.json({ error: "Payments are not configured." }, { status: 503 });
  }

  let body: { amount?: unknown; currency?: unknown; description?: unknown; customerEmail?: unknown; venueId?: unknown; metadata?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const amount = Number(body.amount);
  if (!Number.isFinite(amount) || amount <= 0) {
    return NextResponse.json({ error: "A positive numeric amount is required." }, { status: 400 });
  }

  const currency = typeof body.currency === "string" ? body.currency : "aed";
  const description = typeof body.description === "string" ? body.description : undefined;
  const customerEmail = typeof body.customerEmail === "string" ? body.customerEmail : undefined;
  const venueId = typeof body.venueId === "string" ? body.venueId : null;
  const metadata =
    body.metadata && typeof body.metadata === "object"
      ? (body.metadata as Record<string, string>)
      : undefined;

  try {
    // Resolve the org context (platform owner has no membership row, so fall back to the W&W org).
    let organizationId: string | null = null;
    const serviceRole = createServiceRoleClient();
    const { data: org } = await serviceRole
      .from("organizations")
      .select("id")
      .eq("slug", "w-and-w")
      .single();
    organizationId = (org?.id as string) || null;

    const session = await createCheckoutSession({
      amount,
      currency,
      description,
      customerEmail,
      metadata,
    });

    // Record a pending payment row so the webhook can reconcile it later.
    await recordPayment({
      organization_id: organizationId,
      venue_id: venueId,
      amount,
      currency,
      description: description ?? null,
      status: "pending",
      stripe_session_id: session.id,
      metadata: metadata ?? {},
    });

    return NextResponse.json({ url: session.url, id: session.id });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Checkout failed.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
