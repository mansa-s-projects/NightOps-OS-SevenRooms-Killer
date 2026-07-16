import { NextRequest, NextResponse } from "next/server";
import { createServiceRoleClient } from "@/lib/supabase/serviceRole";
import { isWhatsAppConfigured, sendWhatsAppText } from "@/lib/messaging/whatsapp";

export const runtime = "nodejs";

/**
 * Public booking submission (the page linked in an Instagram bio).
 * Anyone can POST here (anon). Creates a pending public_booking and, if
 * WhatsApp is configured, pings the venue's notification number.
 */
export async function POST(req: NextRequest) {
  let body: {
    venueSlug?: unknown;
    guestName?: unknown;
    guestPhone?: unknown;
    guestEmail?: unknown;
    partySize?: unknown;
    reservationDate?: unknown;
    notes?: unknown;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const venueSlug = typeof body.venueSlug === "string" ? body.venueSlug.trim() : "";
  const guestName = typeof body.guestName === "string" ? body.guestName.trim() : "";
  const guestPhone = typeof body.guestPhone === "string" ? body.guestPhone.trim() : null;
  const guestEmail = typeof body.guestEmail === "string" ? body.guestEmail.trim() : null;
  const reservationDate =
    typeof body.reservationDate === "string" ? body.reservationDate : "";
  const partySize = Number(body.partySize) || 1;
  const notes = typeof body.notes === "string" ? body.notes.trim() : null;

  if (!venueSlug || !guestName || !reservationDate) {
    return NextResponse.json(
      { error: "venueSlug, guestName and reservationDate are required." },
      { status: 400 }
    );
  }

  const supabase = createServiceRoleClient();
  const { data: venue } = await supabase
    .from("venues")
    .select("id, name, social_links")
    .eq("slug", venueSlug)
    .single();

  if (!venue) {
    return NextResponse.json({ error: "Venue not found." }, { status: 404 });
  }

  const { data: booking, error } = await supabase
    .from("public_bookings")
    .insert({
      venue_id: venue.id,
      venue_slug: venueSlug,
      guest_name: guestName,
      guest_phone: guestPhone,
      guest_email: guestEmail,
      party_size: partySize,
      reservation_date: reservationDate,
      notes,
      status: "pending",
      source: "bio",
    })
    .select("id")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 502 });
  }

  // Best-effort WhatsApp alert to the guest (if a phone was provided + WA configured).
  if (guestPhone && isWhatsAppConfigured()) {
    const when = new Date(reservationDate).toLocaleString();
    await sendWhatsAppText(
      guestPhone,
      `Hi ${guestName}, your request for ${venue.name} on ${when} for ${partySize} is received. We'll confirm shortly.`
    );
  }

  return NextResponse.json({ ok: true, id: booking?.id });
}
