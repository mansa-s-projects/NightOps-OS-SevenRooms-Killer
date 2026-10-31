import { requireUser, loadUserMemberships } from "@/lib/auth/guards";
import { createClient } from "@/lib/supabase/server";
import { createServiceRoleClient } from "@/lib/supabase/serviceRole";
import { resolveVenueBranding } from "@/lib/branding/resolve";
import { GROUP_BRAND, getVenueBrand } from "@/lib/config/brand";
import { VenuePickerCard } from "@/components/select-venue/VenuePickerCard";

export const dynamic = "force-dynamic";

interface VenueData {
  slug: string;
  name: string;
  displayName: string;
  subtitle: string;
  status: "LIVE" | "CLOSED";
  guests: number;
  staff: number;
  capacity: number;
  accent: string;
  backgroundImage: string | null;
}

const VENUE_LOCATIONS: Record<string, { subtitle: string }> = {
  ora: { subtitle: "Al Habtoor City · Business Bay · Hilton Dubai Al Habtoor City" },
  avenue: { subtitle: "Shangri-La Dubai · Sheikh Zayed Road" },
  "black-tape": { subtitle: "Al Habtoor City · Business Bay · Hilton Dubai Al Habtoor City" },
};

const VENUE_BACKGROUNDS: Record<string, string> = {
  ora: "/logos/venues/ora.webp.png",
  avenue: "/logos/venues/avenue.webp.png",
  "black-tape": "/logos/venues/tape.webp.png",
};

const VENUE_ACCENTS: Record<string, string> = {
  ora: "#d9ad61",
  avenue: "#d64949",
  "black-tape": "#c9cbd0",
};

export default async function SelectVenuePage() {
  const user = await requireUser();
  const memberships = await loadUserMemberships(user.id);

  const supabase = await createClient();
  const serviceRole = createServiceRoleClient();

  if (process.env.NODE_ENV === "development") {
    console.log("[select-venue] user:", user.id, "isPlatformOwner:", user.isPlatformOwner);
    console.log("[select-venue] org memberships:", memberships.org.length, "venue memberships:", memberships.venues.length);
  }

  let allowedSlugs: string[] = [];

  // All W&W venues so unauthorized siblings can be rendered faded/locked
  const { data: allVenues } = await serviceRole
    .from("venues")
    .select("id, slug, organization_id")
    .order("name");

  const wwuVenues: { slug: string; organization_id: string }[] = (allVenues || []).filter(
    (v: any) => Boolean(VENUE_ACCENTS[v.slug] || VENUE_LOCATIONS[v.slug])
  );

  if (user.isPlatformOwner) {
    allowedSlugs = (allVenues || []).map((v: { slug: string }) => v.slug);
    if (process.env.NODE_ENV === "development") {
      console.log("[select-venue] platform owner: found", allowedSlugs.length, "venues via service role");
    }
  } else {
    allowedSlugs = memberships.venues.map((v) => v.slug);
    if (allowedSlugs.length === 0 && memberships.org.length > 0) {
      const orgIds = memberships.org.map((o) => o.id);
      const { data: orgVenues } = await supabase
        .from("venues")
        .select("slug")
        .in("organization_id", orgIds);
      allowedSlugs = (orgVenues || []).map((v: { slug: string }) => v.slug);
    }
  }

  const allowed = new Set(allowedSlugs);

  // Which venues to render: everything under the orgs the user is affiliated
  // with (their venue memberships / org memberships). Unauthorized ones are
  // shown faded + non-clickable.
  let knownSlugs = allowedSlugs;
  if (!user.isPlatformOwner) {
    const relatedOrgIds: string[] = [...memberships.org.map((o) => o.id)];
    for (const v of wwuVenues) {
      if (allowed.has(v.slug) && !relatedOrgIds.includes(v.organization_id)) {
        relatedOrgIds.push(v.organization_id);
      }
    }
    const uniqueOrgIds = Array.from(new Set(relatedOrgIds));
    if (uniqueOrgIds.length > 0) {
      const { data: orgVenues } = await serviceRole
        .from("venues")
        .select("slug")
        .in("organization_id", uniqueOrgIds);
      knownSlugs = Array.from(new Set((orgVenues || []).map((v: any) => v.slug)));
    }
  }

  const venueDetails: (VenueData | null)[] = await Promise.all(
    knownSlugs.map(async (slug) => {
      const locked = !allowed.has(slug);

      const { data: venue } = await serviceRole
        .from("venues")
        .select("id, name, slug, branding, max_capacity, live_guests, live_staff")
        .eq("slug", slug)
        .single();

      if (!venue) return null;

      const branding = await resolveVenueBranding(slug);
      const brandConfig = getVenueBrand(slug);
      const location = VENUE_LOCATIONS[slug];
      const bgImage = VENUE_BACKGROUNDS[slug];

      const maxCap = venue.max_capacity ?? 0;
      const liveGuests = venue.live_guests ?? 0;
      const liveStaff = venue.live_staff ?? 0;
      const capacityPct = maxCap > 0 ? Math.round((liveGuests / maxCap) * 100) : 0;

      return {
        slug: venue.slug,
        name: venue.name,
        displayName: branding?.displayName || brandConfig?.name || venue.name,
        subtitle: location?.subtitle || "",
        status: "LIVE",
        guests: liveGuests,
        staff: liveStaff,
        capacity: capacityPct,
        accent: branding?.accent || brandConfig?.accent || VENUE_ACCENTS[slug] || "#d8aa55",
        backgroundImage: bgImage || null,
        locked,
        venueCount: wwuVenues.length,
      } as VenueData & { locked: boolean; venueCount: number };
    })
  );

  const venues = venueDetails.filter((v): v is VenueData => v !== null);

  return (
    <main className="min-h-screen text-white select-none" style={{ backgroundColor: "#070808" }}>
      {/* Premium background design: ambient venue glows + grid + vignette */}
      <div className="fixed inset-0 pointer-events-none" aria-hidden="true">
        {/* Base */}
        <div className="absolute inset-0 bg-[#060708]" />
        {/* Large ambient color glows (venue accents) */}
        <div className="absolute hidden sm:block -top-40 -left-32 w-[46rem] h-[46rem] rounded-full blur-[140px]" style={{ background: "radial-gradient(circle, rgba(217,173,97,0.16), transparent 70%)" }} />
        <div className="absolute hidden sm:block -bottom-48 left-1/3 w-[42rem] h-[42rem] rounded-full blur-[150px]" style={{ background: "radial-gradient(circle, rgba(214,73,73,0.13), transparent 70%)" }} />
        <div className="absolute hidden sm:block -top-32 right-[-8rem] w-[44rem] h-[44rem] rounded-full blur-[150px]" style={{ background: "radial-gradient(circle, rgba(201,203,208,0.10), transparent 70%)" }} />
        {/* Faint blueprint grid */}
        <div className="absolute inset-0 opacity-[0.035]" style={{ backgroundImage: "linear-gradient(rgba(255,255,255,0.6) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,0.6) 1px,transparent 1px)", backgroundSize: "54px 54px" }} />
        {/* Diagonal sheen */}
        <div className="absolute inset-0 opacity-[0.04]" style={{ background: "repeating-linear-gradient(135deg, transparent, transparent 22px, rgba(255,255,255,0.5) 23px, transparent 24px)" }} />
        {/* Vignette */}
        <div className="absolute inset-0" style={{ background: "radial-gradient(ellipse 120% 90% at 50% 40%, transparent 55%, rgba(0,0,0,0.55) 100%)" }} />
      </div>

      {/* Content */}
      <div className="relative z-10 mx-auto" style={{ maxWidth: "1600px" }}>
        {/* ── Compact Header ── */}
        <header className="flex items-center justify-end" style={{ padding: "20px clamp(16px,4vw,72px) 0" }}>
          {/* Right section */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3.5 py-1.5">
              <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.5)]" />
              <span className="text-[11px] text-gray-400 font-medium tracking-wide">
                {venues.length} venue{venues.length !== 1 ? "s" : ""}
              </span>
            </div>
            <div className="flex items-center gap-2 rounded-full bg-white/[0.04] border border-white/8 px-3 py-1.5">
              <div className="w-5 h-5 rounded-full bg-gradient-to-br from-amber-400/40 to-amber-600/40 flex items-center justify-center">
                <span className="text-[9px] font-bold text-amber-300/80">
                  {(user.email?.[0] || "U").toUpperCase()}
                </span>
              </div>
            </div>
          </div>
        </header>

        {/* ── Hero Section (centered) ── */}
        <div className="text-center" style={{ padding: "28px clamp(16px,4vw,72px) 0" }}>
          <h2 className="text-[clamp(24px,3vw,40px)] font-semibold tracking-[0.06em] text-[#d9ad61] leading-[1.05] drop-shadow-[0_2px_20px_rgba(217,173,97,0.2)]">
            SELECT VENUE
          </h2>
        </div>

        {/* ── Vehicle Grid ── */}
        <div style={{ padding: "24px clamp(16px,4vw,72px) 64px" }}>
          {venues.length > 0 ? (
            <div
              className="grid w-full venue-grid-cols"
              style={{
                gridTemplateColumns: "repeat(3,minmax(0,1fr))",
                gap: "clamp(14px,2vw,30px)",
              }}
            >
              {/* Responsive override via style tag */}
              <style dangerouslySetInnerHTML={{
                __html: `
                  @media (max-width: 1179px) {
                    .venue-grid-cols { grid-template-columns: repeat(2,minmax(0,1fr)) !important; }
                  }
                  @media (max-width: 759px) {
                    .venue-grid-cols { grid-template-columns: minmax(0,1fr) !important; }
                  }
                `
              }} />
              {venues.map((venue) => (
                <div key={venue.slug} className="min-w-0 overflow-hidden">
                  <VenuePickerCard venue={venue} locked={(venue as any)?.locked === true} />
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-24 text-center">
              <div className="mb-6 grid h-20 w-20 place-items-center rounded-full border border-dashed border-gray-700 bg-gray-900/50">
                <span className="text-3xl text-gray-600">⊡</span>
              </div>
              <h2 className="text-xl font-semibold text-gray-300">No venues assigned</h2>
              <p className="mt-2 max-w-md text-sm text-gray-500">
                You don&apos;t have access to any venues yet. Contact your organization administrator to request access.
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-white/5 px-6 py-6 text-center">
          <p className="text-xs text-gray-600">{GROUP_BRAND.poweredBy}</p>
        </div>
      </div>
    </main>
  );
}