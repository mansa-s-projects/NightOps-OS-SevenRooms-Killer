import { NextRequest, NextResponse } from "next/server";
import { verifyStripeWebhook } from "@/lib/payments/stripe";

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
      const obj = event.data?.object || {};
      // TODO: mark order/booking paid, send confirmation via WhatsApp.
      console.log("[stripe] checkout.session.completed", obj.id);
      break;
    }
    case "payment_intent.succeeded": {
      const obj = event.data?.object || {};
      console.log("[stripe] payment_intent.succeeded", obj.id);
      break;
    }
    case "charge.refunded": {
      const obj = event.data?.object || {};
      console.log("[stripe] charge.refunded", obj.id);
      break;
    }
    default:
      break;
  }

  return NextResponse.json({ received: true });
}
