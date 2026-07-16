import { NextRequest, NextResponse } from "next/server";
import { streamConciergeReply, isConciergeConfigured, ConciergeMessage } from "@/lib/ai/concierge";
import { getRateLimitKey, checkRateLimit } from "@/lib/api-helpers";

export const runtime = "nodejs";

const ALLOWED_ROLES: ConciergeMessage["role"][] = ["system", "user", "assistant"];

export async function POST(req: NextRequest) {
  // Rate limit: generous for an internal ops assistant.
  const key = getRateLimitKey(req);
  if (!checkRateLimit(key, 60, 60_000)) {
    return NextResponse.json({ error: "Rate limit exceeded. Slow down." }, { status: 429 });
  }

  if (!isConciergeConfigured()) {
    return NextResponse.json(
      { error: "Concierge is not configured on the server." },
      { status: 503 }
    );
  }

  let body: { messages?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const raw = Array.isArray(body.messages) ? body.messages : [];
  const messages: ConciergeMessage[] = raw
    .filter(
      (m): m is ConciergeMessage =>
        m !== null &&
        typeof m === "object" &&
        "role" in m &&
        "content" in m &&
        ALLOWED_ROLES.includes((m as ConciergeMessage).role) &&
        typeof (m as ConciergeMessage).content === "string"
    )
    .map((m) => ({ role: (m as ConciergeMessage).role, content: (m as ConciergeMessage).content }));

  if (messages.length === 0 || messages[messages.length - 1].role !== "user") {
    return NextResponse.json(
      { error: "A non-empty conversation ending in a user message is required." },
      { status: 400 }
    );
  }

  try {
    const stream = await streamConciergeReply(messages);
    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Concierge request failed.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
