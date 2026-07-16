import { NextRequest, NextResponse } from "next/server";
import { sendWhatsAppText, sendWhatsAppTemplate, isWhatsAppConfigured } from "@/lib/messaging/whatsapp";
import { getRateLimitKey, checkRateLimit } from "@/lib/api-helpers";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const key = getRateLimitKey(req);
  if (!checkRateLimit(key, 30, 60_000)) {
    return NextResponse.json({ error: "Rate limit exceeded." }, { status: 429 });
  }

  if (!isWhatsAppConfigured()) {
    return NextResponse.json({ error: "WhatsApp is not configured." }, { status: 503 });
  }

  let body: { to?: unknown; message?: unknown; template?: unknown; language?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const to = typeof body.to === "string" ? body.to : "";
  if (!to) {
    return NextResponse.json({ error: "A recipient `to` is required." }, { status: 400 });
  }

  try {
    if (typeof body.template === "string") {
      const res = await sendWhatsAppTemplate(
        to,
        body.template,
        typeof body.language === "string" ? body.language : "en"
      );
      if (!res.ok) return NextResponse.json({ error: res.error }, { status: 502 });
      return NextResponse.json({ ok: true, id: res.id });
    }

    const message = typeof body.message === "string" ? body.message : "";
    if (!message) {
      return NextResponse.json({ error: "A `message` is required for text sends." }, { status: 400 });
    }
    const res = await sendWhatsAppText(to, message);
    if (!res.ok) return NextResponse.json({ error: res.error }, { status: 502 });
    return NextResponse.json({ ok: true, id: res.id });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Notification failed.";
    return NextResponse.json({ error: msg }, { status: 502 });
  }
}
