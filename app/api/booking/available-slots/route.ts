import { NextRequest, NextResponse } from "next/server";
import { createServiceRoleClient } from "@/lib/supabase/serviceRole";

export const runtime = "nodejs";

interface Slot {
  time: string;
  label: string;
  available: boolean;
}

/**
 * GET /api/booking/available-slots
 * Query: ?calendar_id=UUID&date=YYYY-MM-DD&service_id=UUID
 *
 * Returns available time slots for a given calendar + date + service.
 * Reads availability_schedules → availability_rules + availability_overrides
 * then subtracts existing calendar_bookings that overlap.
 */
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const calendarId = searchParams.get("calendar_id");
  const dateStr = searchParams.get("date");
  const serviceId = searchParams.get("service_id");

  if (!calendarId || !dateStr) {
    return NextResponse.json(
      { error: "calendar_id and date are required" },
      { status: 400 }
    );
  }

  const supabase = createServiceRoleClient();

  try {
    // 1. Fetch the calendar to get slot_interval_minutes, default_duration_minutes, min/max notice
    const { data: calendar, error: calErr } = await supabase
      .from("booking_calendars")
      .select(
        "id, name, timezone, default_duration_minutes, slot_interval_minutes, minimum_duration_minutes, maximum_duration_minutes, minimum_notice_minutes, maximum_advance_days, capacity_per_slot, buffer_before_minutes, buffer_after_minutes"
      )
      .eq("id", calendarId)
      .single();

    if (calErr || !calendar) {
      return NextResponse.json({ error: "Calendar not found" }, { status: 404 });
    }

    // 2. Parse the date
    const targetDate = new Date(dateStr + "T00:00:00");
    const dayOfWeek = targetDate.getUTCDay(); // 0=Sun, 6=Sat
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Check minimum notice (can't book too soon)
    const minNoticeMs = (calendar.minimum_notice_minutes ?? 120) * 60 * 1000;
    const now = new Date();
    const earliestSlot = new Date(now.getTime() + minNoticeMs);

    // Check maximum advance (can't book too far out)
    if (calendar.maximum_advance_days) {
      const maxDate = new Date(today);
      maxDate.setDate(maxDate.getDate() + calendar.maximum_advance_days);
      if (targetDate > maxDate) {
        return NextResponse.json({
          slots: [],
          message: `Bookings can only be made up to ${calendar.maximum_advance_days} days in advance`,
        });
      }
    }

    // 3. Get the service duration (or fallback to calendar default)
    let durationMinutes = calendar.default_duration_minutes ?? 60;
    if (serviceId) {
      const { data: service } = await supabase
        .from("booking_services")
        .select("duration_minutes")
        .eq("id", serviceId)
        .single();
      if (service?.duration_minutes) {
        durationMinutes = service.duration_minutes;
      }
    }

    // Clamp to min/max
    if (calendar.minimum_duration_minutes && durationMinutes < calendar.minimum_duration_minutes) {
      durationMinutes = calendar.minimum_duration_minutes;
    }
    if (calendar.maximum_duration_minutes && durationMinutes > calendar.maximum_duration_minutes) {
      durationMinutes = calendar.maximum_duration_minutes;
    }

    // 4. Find schedules assigned to this calendar
    const { data: assignments } = await supabase
      .from("calendar_schedule_assignments")
      .select("schedule_id")
      .eq("calendar_id", calendarId);

    if (!assignments || assignments.length === 0) {
      return NextResponse.json({ slots: [], message: "No availability schedule configured" });
    }

    const scheduleIds = assignments.map((a) => a.schedule_id);

    // 5. Get availability rules for the day of week
    const { data: rules } = await supabase
      .from("availability_rules")
      .select("id, schedule_id, start_time, end_time, is_available")
      .in("schedule_id", scheduleIds)
      .eq("day_of_week", dayOfWeek)
      .eq("is_available", true)
      .order("start_time");

    if (!rules || rules.length === 0) {
      return NextResponse.json({ slots: [], message: "No availability for this day" });
    }

    // 6. Check for date-specific overrides
    const { data: overrides } = await supabase
      .from("availability_overrides")
      .select("schedule_id, start_time, end_time, is_available")
      .in("schedule_id", scheduleIds)
      .eq("override_date", dateStr)
      .order("start_time");

    // Build a map of overrides by schedule_id
    const overrideMap = new Map<string, { start_time: string | null; end_time: string | null; is_available: boolean }>();
    if (overrides) {
      for (const ov of overrides) {
        overrideMap.set(ov.schedule_id, ov);
      }
    }

    // 7. Generate candidate time slots from the rules (respecting overrides)
    const slotInterval = calendar.slot_interval_minutes ?? 30;
    const bufferBefore = calendar.buffer_before_minutes ?? 0;
    const bufferAfter = calendar.buffer_after_minutes ?? 0;
    const capacityPerSlot = calendar.capacity_per_slot ?? 1;

    // Merge all rule time ranges into one set of intervals
    const timeRanges: { start: string; end: string }[] = [];
    for (const rule of rules) {
      // Check if this schedule has a date-specific override
      const override = overrideMap.get(rule.schedule_id);
      if (override) {
        if (!override.is_available) continue; // date is blocked
        if (override.start_time && override.end_time) {
          timeRanges.push({ start: override.start_time, end: override.end_time });
        }
        // If override has no times but is_available=true, use the rule times
        else {
          timeRanges.push({ start: rule.start_time, end: rule.end_time });
        }
      } else {
        timeRanges.push({ start: rule.start_time, end: rule.end_time });
      }
    }

    // Generate slots from time ranges
    const candidateSlots: string[] = [];
    for (const range of timeRanges) {
      const [startH, startM] = range.start.split(":").map(Number);
      const [endH, endM] = range.end.split(":").map(Number);
      let currentMin = startH * 60 + startM;
      const endMin = endH * 60 + endM;

      while (currentMin + durationMinutes + bufferAfter <= endMin) {
        const hh = String(Math.floor(currentMin / 60)).padStart(2, "0");
        const mm = String(currentMin % 60).padStart(2, "0");
        candidateSlots.push(`${hh}:${mm}`);
        currentMin += slotInterval;
      }
    }

    if (candidateSlots.length === 0) {
      return NextResponse.json({ slots: [], message: "No available time slots" });
    }

    // 8. Get existing bookings for this date that might conflict
    const dayStart = `${dateStr}T00:00:00Z`;
    const dayEnd = `${dateStr}T23:59:59Z`;

    const { data: existingBookings } = await supabase
      .from("calendar_bookings")
      .select("starts_at, ends_at, attendee_count")
      .eq("calendar_id", calendarId)
      .not("status", "in", `("cancelled","no_show")`)
      .gte("starts_at", dayStart)
      .lte("starts_at", dayEnd);

    // Helper to check if a slot conflicts with existing bookings
    function hasConflict(slotTime: string): boolean {
      const slotStart = new Date(`${dateStr}T${slotTime}:00Z`);
      const slotEnd = new Date(slotStart.getTime() + durationMinutes * 60 * 1000 + bufferAfter * 60 * 1000);

      if (existingBookings) {
        for (const existing of existingBookings) {
          const existingStart = new Date(existing.starts_at);
          const existingEnd = new Date(existing.ends_at);
          // Check overlap
          if (slotStart < existingEnd && slotEnd > existingStart) {
            return true;
          }
        }
      }
      return false;
    }

    // 9. Build final slots array
    const slots: Slot[] = candidateSlots.map((time) => {
      const slotStart = new Date(`${dateStr}T${time}:00Z`);

      // Check minimum notice
      let available = slotStart > earliestSlot;

      // Check conflict
      if (available && hasConflict(time)) {
        available = false;
      }

      // Format label in venue timezone or UTC
      const [h, m] = time.split(":").map(Number);
      const period = h >= 12 ? "PM" : "AM";
      const h12 = h === 0 ? 12 : h > 12 ? h - 12 : h;
      const label = `${h12}:${String(m).padStart(2, "0")} ${period}`;

      return { time, label, available };
    });

    return NextResponse.json({ slots, calendar, durationMinutes });
  } catch (err) {
    console.error("available-slots error:", err);
    return NextResponse.json(
      { error: "Failed to compute available slots" },
      { status: 500 }
    );
  }
}