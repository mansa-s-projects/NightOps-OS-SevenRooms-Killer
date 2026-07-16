import { NextRequest, NextResponse } from "next/server";
import { verifyStripeWebhook, updatePaymentBySession } from "@/lib/payments/stripe";

export const runtime = "nodejs";

/**
 * Stripe webhook receiver. Verifies the signature with the raw body, then
 * handles the subset of events we care about. Add business logic per event type.
 */
export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const signature = req.headers.get("stripe-signature");

  if (!verifyStripeWebhook(rawBody, signature)) {
    return NextResponse.json({ error: "Invalid signature." }, { status: 400 });
  }

  let event: { type?: string; data?: { object?: Record<string, unknown> } };
  try {
    event = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  switch (event.type) {
    case "checkout.session.completed": {
      const obj = (event.data?.object || {}) as {
        id?: string;
        payment_intent?: string;
        customer_email?: string;
        amount_total?: number;
        currency?: string;
      };
      if (obj.id) {
        try {
          await updatePaymentBySession(obj.id, {
            status: "succeeded",
            stripe_payment_intent: obj.payment_intent || null,
            stripe_customer_email: obj.customer_email || null,
          });
        } catch (err) {
          console.error("[stripe] failed to mark payment succeeded", err);
        }
      }
      // TODO: send WhatsApp confirmation to the customer.
      break;
    }
    case "payment_intent.succeeded": {
      const obj = event.data?.object || {};
      console.log("[stripe] payment_intent.succeeded", obj.id);
      break;
    }
    case "charge.refunded": {
      const obj = (event.data?.object || {}) as { id?: string; payment_intent?: string };
      if (obj.payment_intent) {
        // Best-effort: mark by payment intent if session id unknown.
        try {
          const { createServiceRoleClient } = await import("@/lib/supabase/serviceRole");
          const supabase = createServiceRoleClient();
          await supabase
            .from("payments")
            .update({ status: "refunded", updated_at: new Date().toISOString() })
            .eq("stripe_payment_intent", obj.payment_intent);
        } catch (err) {
          console.error("[stripe] failed to mark payment refunded", err);
        }
      }
      break;
    }
    default:
      break;
  }

  return NextResponse.json({ received: true });
}
