import { notFound } from "next/navigation";
import { createServiceRoleClient } from "@/lib/supabase/serviceRole";
import { BookPageClient } from "./BookPageClient";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export default async function BookPage({ params }: PageProps) {
  const { slug } = await params;
  const supabase = createServiceRoleClient();

  // 1. Look up the venue by slug
  const { data: venue } = await supabase
    .from("venues")
    .select("id, name, slug, branding")
    .eq("slug", slug)
    .single();

  if (!venue) notFound();

  const branding = (venue.branding as { accent?: string }) || {};
  const accent = branding.accent || "#d8aa55";

  // 2. Find published booking calendars for this venue
  const { data: calendars } = await supabase
    .from("booking_calendars")
    .select(
      "id, name, slug, public_description, calendar_type, default_duration_minutes, slot_interval_minutes, capacity_per_slot, require_phone, require_email, require_guest_notes, color, timezone, minimum_notice_minutes, maximum_advance_days, buffer_before_minutes, buffer_after_minutes, auto_confirm, require_approval"
    )
    .eq("venue_id", venue.id)
    .eq("public_enabled", true)
    .eq("status", "published")
    .order("name");

  // 3. Get services for all calendars
  const calendarIds = calendars?.map((c) => c.id) ?? [];
  const services: Record<string, any[]> = {};

  if (calendarIds.length > 0) {
    const { data: allServices } = await supabase
      .from("booking_services")
      .select("id, name, description, duration_minutes, price, currency, capacity, category, calendar_id")
      .in("calendar_id", calendarIds)
      .eq("status", "active")
      .eq("public_enabled", true)
      .order("name");

    if (allServices) {
      for (const svc of allServices) {
        if (!services[svc.calendar_id]) services[svc.calendar_id] = [];
        services[svc.calendar_id].push(svc);
      }
    }
  }

  const serializedCalendars = (calendars ?? []).map((cal) => ({
    ...cal,
    services: services[cal.id] ?? [],
  }));

  // 4. No published calendars
  if (serializedCalendars.length === 0) {
    return (
      <main
        className="min-h-screen flex flex-col items-center justify-center px-5 py-12"
        style={{
          background:
            "radial-gradient(120% 80% at 50% 0%, #15110a 0%, #0a0c0c 60%, #050606 100%)",
          color: "#f2f2ed",
        }}
      >
        <div className="w-full max-w-md text-center">
          <div
            className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full border"
            style={{ borderColor: `${accent}55`, background: `${accent}14` }}
          >
            <span className="text-2xl font-bold" style={{ color: accent }}>
              {venue.name.charAt(0)}
            </span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight">{venue.name}</h1>
          <div className="mt-6 rounded-xl border border-white/10 bg-white/[0.03] px-5 py-6">
            <p className="text-sm text-[#9eb0b5]">
              Online booking is not currently available. Please contact the venue directly.
            </p>
          </div>
          <p className="mt-10 text-[11px] text-[#5c6a6b]">
            Powered by NightOps OS
          </p>
        </div>
      </main>
    );
  }

  return (
    <main
      className="min-h-screen flex flex-col items-center px-4 py-8 sm:px-5 sm:py-12"
      style={{
        background:
          "radial-gradient(120% 80% at 50% 0%, #15110a 0%, #0a0c0c 60%, #050606 100%)",
        color: "#f2f2ed",
      }}
    >
      <div className="w-full max-w-lg">
        {/* Venue header */}
        <div className="text-center mb-8">
          <div
            className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full border"
            style={{ borderColor: `${accent}55`, background: `${accent}14` }}
          >
            <span className="text-2xl font-bold" style={{ color: accent }}>
              {venue.name.charAt(0)}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">
            {venue.name}
          </h1>
          <p className="mt-1 text-sm text-[#9eb0b5]">Reserve your experience</p>
        </div>

        {/* Booking Form */}
        <BookPageClient
          venueId={venue.id}
          venueName={venue.name}
          accent={accent}
          calendars={serializedCalendars}
        />

        {/* Footer */}
        <p className="mt-10 text-center text-[11px] text-[#5c6a6b]">
          Powered by NightOps OS
        </p>
      </div>
    </main>
  );
}