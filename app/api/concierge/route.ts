import { NextRequest, NextResponse } from "next/server";
import { streamConciergeReply, isConciergeConfigured, ConciergeMessage } from "@/lib/ai/concierge";
import { getRateLimitKey, checkRateLimit } from "@/lib/api-helpers";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

const ALLOWED_ROLES: ConciergeMessage["role"][] = ["system", "user", "assistant"];

async function getLiveContextString(supabase: any): Promise<string> {
  try {
    const [
      { data: venues },
      { data: reservations },
      { data: incidents },
      { data: staff }
    ] = await Promise.all([
      supabase.from("venues").select("name, slug, live_guests, live_staff, max_capacity"),
      supabase.from("reservations").select("guest_count, contact_phone, reservation_date, conversation_summary, status").order("reservation_date", { ascending: true }).limit(10),
      supabase.from("incidents").select("category, severity, location, description, status").limit(5),
      supabase.from("staff_profiles").select("employee_code, job_title, department, employment_status").limit(15)
    ]);

    let context = "";

    // 1. Venues
    context += "### Active Venues\n";
    if (venues && venues.length > 0) {
      venues.forEach((v: any) => {
        context += `- **${v.name}** (${v.slug}): Guests: ${v.live_guests}/${v.max_capacity}, On-duty Staff: ${v.live_staff}\n`;
      });
    } else {
      context += "No active venues found.\n";
    }
    context += "\n";

    // 2. Reservations
    context += "### Today's Reservations (Latest 10)\n";
    if (reservations && reservations.length > 0) {
      reservations.forEach((r: any) => {
        const dateStr = new Date(r.reservation_date).toLocaleDateString("en-US", { timeZone: "Asia/Dubai" });
        context += `- **[${r.status.toUpperCase()}]** Phone: ${r.contact_phone}, PAX: ${r.guest_count}, Date: ${dateStr}\n  *Summary*: ${r.conversation_summary || "No summary provided"}\n`;
      });
    } else {
      context += "No reservations scheduled.\n";
    }
    context += "\n";

    // 3. Incidents
    context += "### Open Incidents (Latest 5)\n";
    if (incidents && incidents.length > 0) {
      incidents.forEach((i: any) => {
        context += `- **[${i.status.toUpperCase()} - ${i.severity.toUpperCase()}]** Category: ${i.category} at ${i.location}\n  *Desc*: ${i.description}\n`;
      });
    } else {
      context += "No active incidents reported.\n";
    }
    context += "\n";

    // 4. Staff Profiles
    context += "### On-duty & Staff Profiles (Latest 15)\n";
    if (staff && staff.length > 0) {
      staff.forEach((s: any) => {
        context += `- [${s.employee_code}] ${s.job_title} (Dept: ${s.department}, Status: ${s.employment_status})\n`;
      });
    } else {
      context += "No staff profiles registered.\n";
    }

    return context;
  } catch (err) {
    console.error("Failed to build live context for concierge:", err);
    return "Error: Could not retrieve live database context.";
  }
}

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
    const supabase = await createClient();
    const liveContext = await getLiveContextString(supabase);

    // Enrich messages with live operations context just before the user's latest query
    const enrichedMessages: ConciergeMessage[] = [
      ...messages.slice(0, -1),
      {
        role: "system" as const,
        content: `[LIVE OPERATIONS CONTEXT]\nHere is the current real-time state of the venues, reservations, incidents, and staff:\n\n${liveContext}\n\nUse this information to answer the user's query if relevant. Do not expose these raw tables unless explicitly asked; summarize or use the facts naturally to answer.`
      },
      messages[messages.length - 1]
    ];

    const { stream, model } = await streamConciergeReply(enrichedMessages);
    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
        "X-Model-Used": model,
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Concierge request failed.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
