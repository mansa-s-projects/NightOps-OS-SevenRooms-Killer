import { NextRequest, NextResponse } from "next/server";
import { createServiceRoleClient } from "@/lib/supabase/serviceRole";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/booking/create
 *
 * Creates a public booking on a booking_calendar.
 * Validates input, checks availability, checks for conflicts,
 * generates tokens, and inserts into calendar_bookings.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      calendar_id: calendarId,
      venue_id: venueId,
      service_id: serviceId,
      date,
      time,
      firstName,
      lastName,
      email,
      phone,
      notes,
      attendeeCount,
    } = body;

    // Basic validation
    if (!calendarId || !date || !time || !firstName) {
      return NextResponse.json(
        { error: "calendar_id, date, time, and firstName are required" },
        { status: 400 }
      );
    }

    const supabase = createServiceRoleClient();

    // 1. Look up the calendar to get org_id, settings
    const { data: calendar, error: calErr } = await supabase
      .from("booking_calendars")
      .select(
        "id, organization_id, venue_id, name, default_duration_minutes, slot_interval_minutes, minimum_notice_minutes, capacity_per_slot, require_phone, require_email, require_approval, timezone, buffer_after_minutes"
      )
      .eq("id", calendarId)
      .single();

    if (calErr || !calendar) {
      return NextResponse.json({ error: "Calendar not found" }, { status: 404 });
    }

    if (!calendar.organization_id) {
      return NextResponse.json({ error: "Calendar has no organization" }, { status: 400 });
    }

    // 2. If phone is required, validate it
    if (calendar.require_phone && !phone) {
      return NextResponse.json(
        { error: "Phone number is required for this calendar" },
        { status: 400 }
      );
    }

    // 3. If service_id provided, look up service duration
    let durationMinutes = calendar.default_duration_minutes ?? 60;
    if (serviceId) {
      const { data: service } = await supabase
        .from("booking_services")
        .select("duration_minutes, name, capacity")
        .eq("id", serviceId)
        .single();

      if (service?.duration_minutes) {
        durationMinutes = service.duration_minutes;
      }
    }

    // 4. Build starts_at / ends_at
    const startsAt = new Date(`${date}T${time}:00`);
    // If the timezone is set to Asia/Dubai, we need to offset accordingly
    // For simplicity, treat input time as-is and let the DB handle tz
    const endsAt = new Date(startsAt.getTime() + durationMinutes * 60 * 1000);

    // 5. Check minimum notice
    const minNoticeMinutes = calendar.minimum_notice_minutes ?? 120;
    const now = new Date();
    const minStart = new Date(now.getTime() + minNoticeMinutes * 60 * 1000);
    if (startsAt < minStart) {
      return NextResponse.json(
        { error: `Bookings must be made at least ${minNoticeMinutes} minutes in advance` },
        { status: 400 }
      );
    }

    // 6. Check for conflicts using the DB function
    const { data: conflicts, error: conflictErr } = await supabase.rpc(
      "check_booking_conflict",
      {
        p_calendar_id: calendarId,
        p_starts_at: startsAt.toISOString(),
        p_ends_at: endsAt.toISOString(),
        p_exclude_booking_id: null,
      }
    );

    if (conflictErr) {
      console.error("Conflict check error:", conflictErr);
      return NextResponse.json({ error: "Could not verify availability" }, { status: 502 });
    }

    if (conflicts && conflicts.length > 0) {
      return NextResponse.json(
        { error: "This time slot is no longer available. Please choose another time." },
        { status: 409 }
      );
    }

    // 7. Generate the booking reference using the DB function
    const { data: refResult } = await supabase.rpc("generate_booking_reference");
    const bookingReference = refResult ?? generateClientRef();

    // 8. Generate tokens
    const confirmationToken = crypto.randomUUID();
    const cancellationToken = crypto.randomUUID();
    const rescheduleToken = crypto.randomUUID();

    const fullName = [firstName, lastName].filter(Boolean).join(" ");

    // 9. Determine the actual venue_id
    const actualVenueId = venueId || calendar.venue_id;

    // 10. Insert the booking
    const { data: booking, error: insertErr } = await supabase
      .from("calendar_bookings")
      .insert({
        organization_id: calendar.organization_id,
        venue_id: actualVenueId,
        calendar_id: calendarId,
        service_id: serviceId || null,
        booking_reference: bookingReference,
        title: `Booking - ${fullName}`,
        status: (calendar as any).require_approval ? "pending" : "confirmed",
        source: "public",
        starts_at: startsAt.toISOString(),
        ends_at: endsAt.toISOString(),
        timezone: calendar.timezone ?? "Asia/Dubai",
        attendee_count: attendeeCount ?? 1,
        guest_first_name: firstName,
        guest_last_name: lastName || null,
        guest_email: email || null,
        guest_phone: phone || null,
        public_notes: notes || null,
        confirmation_token: confirmationToken,
        cancellation_token: cancellationToken,
        reschedule_token: rescheduleToken,
      })
      .select(
        "id, booking_reference, confirmation_token, cancellation_token, reschedule_token, status"
      )
      .single();

    if (insertErr) {
      console.error("Booking insert error:", insertErr);
      return NextResponse.json({ error: "Failed to create booking" }, { status: 502 });
    }

    return NextResponse.json({
      ok: true,
      booking: {
        id: booking.id,
        reference: booking.booking_reference,
        status: booking.status,
        confirmationToken: booking.confirmation_token,
        cancellationToken: booking.cancellation_token,
        rescheduleToken: booking.reschedule_token,
      },
    });
  } catch (err) {
    console.error("booking/create error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

function generateClientRef(): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let result = "";
  for (let i = 0; i < 8; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}