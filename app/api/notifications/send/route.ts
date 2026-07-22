import { NextRequest, NextResponse } from "next/server";
import { createServiceRoleClient } from "@/lib/supabase/serviceRole";
import {
  queueNotification,
  sendNotification,
  getNotificationsForReservation,
  getNotificationsForBooking,
  queueTemplateNotification,
  type QueueInput,
} from "@/lib/notifications/queue";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// ============================================================
// POST /api/notifications/send
//
// Creates and optionally processes a notification immediately.
// Body:
//   {
//     organization_id: string (required)
//     venue_id?: string
//     reservation_id?: string
//     booking_id?: string
//     guest_id?: string
//     message_type: string (required)
//     channel: "email" | "sms" | "whatsapp" | "internal" (required)
//     recipient: string (required)
//     recipient_name?: string
//     recipient_email?: string  (alias for recipient)
//     recipient_phone?: string  (alias for recipient)
//     body: string (required if no template_id)
//     subject?: string
//     template_id?: string
//     use_template?: boolean    — if true, looks up template by message_type+channel
//     send_now?: boolean        — if true, processes immediately after queuing
//     variables?: Record<string, string> — template variables for template-based sends
//     scheduled_for?: string    — ISO timestamp for delayed send
//   }
// ============================================================
export async function POST(req: NextRequest) {
  try {
    // Import createClient for auth check
    const { createClient } = await import("@/lib/supabase/server");
    const supabase = await createClient();

    // Verify user is authenticated
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const {
      organization_id: orgId,
      venue_id: venueId,
      reservation_id: reservationId,
      booking_id: bookingId,
      guest_id: guestId,
      message_type: messageType,
      channel,
      recipient,
      recipient_name: recipientName,
      recipient_email: recipientEmail,
      recipient_phone: recipientPhone,
      body: bodyText,
      subject,
      template_id: templateId,
      use_template: useTemplate,
      send_now: sendNow,
      variables,
      scheduled_for: scheduledFor,
    } = body;

    // Validate required fields
    if (!orgId) {
      return NextResponse.json({ error: "organization_id is required" }, { status: 400 });
    }

    // Verify user has permission to send notifications for this organization
    const { data: membership } = await supabase
      .from("memberships")
      .select("id")
      .eq("user_id", user.id)
      .eq("organization_id", orgId)
      .eq("active", true)
      .single();

    if (!membership) {
      return NextResponse.json(
        { error: "Not authorized to send notifications for this organization" },
        { status: 403 }
      );
    }

    if (!messageType) {
      return NextResponse.json({ error: "message_type is required" }, { status: 400 });
    }

    if (!channel) {
      return NextResponse.json({ error: "channel is required" }, { status: 400 });
    }

    if (!["email", "sms", "whatsapp", "internal"].includes(channel)) {
      return NextResponse.json(
        { error: `Invalid channel: ${channel}. Must be email, sms, whatsapp, or internal` },
        { status: 400 }
      );
    }

    // Resolve recipient from various aliases
    const actualRecipient =
      recipient || recipientEmail || recipientPhone || "";
    if (!actualRecipient) {
      return NextResponse.json(
        { error: "recipient (or recipient_email/recipient_phone) is required" },
        { status: 400 }
      );
    }

    let queueResult;

    if (useTemplate && variables) {
      // Template-based send — look up and render template
      queueResult = await queueTemplateNotification({
        organization_id: orgId,
        venue_id: venueId,
        reservation_id: reservationId,
        booking_id: bookingId,
        guest_id: guestId,
        message_type: messageType,
        channel: channel as QueueInput["channel"],
        recipient: actualRecipient,
        language: body.language ?? "en",
        variables,
        scheduled_for: scheduledFor,
      });
    } else if (templateId || bodyText) {
      // Direct queue with explicit body or template_id
      const queueInput: QueueInput = {
        organization_id: orgId,
        venue_id: venueId,
        reservation_id: reservationId,
        booking_id: bookingId,
        guest_id: guestId,
        message_type: messageType,
        channel: channel as QueueInput["channel"],
        recipient: actualRecipient,
        template_id: templateId,
        rendered_subject: subject || undefined,
        rendered_body: bodyText || "",
        scheduled_for: scheduledFor,
      };

      queueResult = await queueNotification(queueInput);
    } else {
      return NextResponse.json(
        {
          error:
            "Either body (for direct send), template_id, or use_template=true with variables is required",
        },
        { status: 400 }
      );
    }

    if (!queueResult.ok) {
      return NextResponse.json(
        { error: queueResult.error || "Failed to queue notification" },
        { status: 502 }
      );
    }

    // If send_now is true, process immediately
    if (sendNow && queueResult.queueItem) {
      const sendResult = await sendNotification(queueResult.queueItem);
      return NextResponse.json({
        ok: true,
        queued: true,
        processed: true,
        queueItem: queueResult.queueItem,
        sendResult,
      });
    }

    return NextResponse.json({
      ok: true,
      queued: true,
      processed: false,
      queueItem: queueResult.queueItem,
    });
  } catch (err) {
    console.error("[POST /api/notifications/send] Error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// ============================================================
// GET /api/notifications/send?reservation_id=xxx&booking_id=xxx
//
// Lists notification queue items for a reservation or booking.
// ============================================================
export async function GET(req: NextRequest) {
  try {
    // Import createClient for auth check
    const { createClient } = await import("@/lib/supabase/server");
    const supabase = await createClient();

    // Verify user is authenticated
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const reservationId = searchParams.get("reservation_id");
    const bookingId = searchParams.get("booking_id");

    if (!reservationId && !bookingId) {
      return NextResponse.json(
        { error: "reservation_id or booking_id query parameter is required" },
        { status: 400 }
      );
    }

    let items;
    if (reservationId) {
      items = await getNotificationsForReservation(reservationId);
    } else {
      items = await getNotificationsForBooking(bookingId!);
    }

    return NextResponse.json({ ok: true, notifications: items });
  } catch (err) {
    console.error("[GET /api/notifications/send] Error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}