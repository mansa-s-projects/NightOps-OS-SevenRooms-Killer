import "server-only";
import * as crypto from "crypto";

/**
 * Stripe integration without the SDK (keeps the dependency surface small).
 * Uses the Stripe REST API directly with the secret key. All calls are
 * server-side only.
 *
 * Required env:
 *   - STRIPE_SECRET_KEY
 *   - STRIPE_WEBHOOK_SECRET  (for webhook signature verification)
 *   - NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY (client-side, if you render Stripe.js)
 *   - NEXT_PUBLIC_APP_URL (used as the success/cancel base URL)
 */

const STRIPE_API = "https://api.stripe.com/v1";

const SECRET_KEY = (process.env.STRIPE_SECRET_KEY || "").trim();
const WEBHOOK_SECRET = (process.env.STRIPE_WEBHOOK_SECRET || "").trim();
const APP_URL = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:5173";

export function isStripeConfigured(): boolean {
  return Boolean(SECRET_KEY);
}

function authHeader(): Record<string, string> {
  if (!SECRET_KEY) throw new Error("Stripe is not configured (missing STRIPE_SECRET_KEY).");
  // Stripe expects HTTP Basic auth with the secret key as the username.
  const encoded = Buffer.from(`${SECRET_KEY}:`).toString("base64");
  return {
    Authorization: `Basic ${encoded}`,
    "Content-Type": "application/x-www-form-urlencoded",
  };
}

function toForm(params: Record<string, string>): string {
  return Object.entries(params)
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
    .join("&");
}

export interface CheckoutOptions {
  amount: number; // in the smallest currency unit (e.g. cents)
  currency?: string; // default "aed"
  description?: string;
  customerEmail?: string;
  metadata?: Record<string, string>;
}

/**
 * Create a Stripe Checkout Session and return its hosted URL.
 */
export async function createCheckoutSession(opts: CheckoutOptions): Promise<{ url: string; id: string }> {
  const params: Record<string, string> = {
    mode: "payment",
    "line_items[0][price_data][currency]": (opts.currency || "aed").toLowerCase(),
    "line_items[0][price_data][product_data][name]":
      opts.description || "NightOps venue service",
    "line_items[0][price_data][unit_amount]": String(Math.round(opts.amount)),
    "line_items[0][quantity]": "1",
    "payment_intent_data[metadata][source]": "nightops",
    success_url: `${APP_URL}/owner/billing?status=success&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${APP_URL}/owner/billing?status=cancelled`,
  };
  if (opts.customerEmail) params.customer_email = opts.customerEmail;
  if (opts.metadata) {
    Object.entries(opts.metadata).forEach(([k, v], i) => {
      params[`metadata[${k}]`] = v;
    });
  }

  const res = await fetch(`${STRIPE_API}/checkout/sessions`, {
    method: "POST",
    headers: authHeader(),
    body: toForm(params),
  });

  const data = (await res.json()) as { id?: string; url?: string; error?: { message?: string } };
  if (!res.ok || !data.url || !data.id) {
    throw new Error(`Stripe checkout failed: ${data.error?.message || res.status}`);
  }
  return { id: data.id, url: data.url };
}

/**
 * Verify a Stripe webhook signature (raw body + Stripe-Signature header).
 */
export function verifyStripeWebhook(rawBody: string, signature: string | null): boolean {
  if (!WEBHOOK_SECRET || !signature) return false;
  const parts = signature.split(",").reduce<Record<string, string>>((acc, p) => {
    const [k, v] = p.split("=");
    if (k && v) acc[k.trim()] = v;
    return acc;
  }, {});
  const expectedSig = parts["v1"];
  const timestamp = parts["t"];
  if (!expectedSig || !timestamp) return false;

  const signedPayload = `${timestamp}.${rawBody}`;
  const hmac = crypto
    .createHmac("sha256", WEBHOOK_SECRET)
    .update(signedPayload)
    .digest("hex");

  // Constant-time compare.
  const a = Buffer.from(hmac);
  const b = Buffer.from(expectedSig);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
