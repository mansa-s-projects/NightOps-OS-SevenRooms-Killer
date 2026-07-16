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
  heroImage: string | null;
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

// Shared nightlife atmosphere scene; per-venue accent tint differentiates the cards.
// Drop real per-venue photos in /logos/Venue_Picker/ and map each slug here.
const VENUE_HEROES: Record<string, string> = {
  ora: "/logos/Venue_Picker/venue-picker-unified.png",
  avenue: "/logos/Venue_Picker/venue-picker-unified.png",
  "black-tape": "/logos/Venue_Picker/venue-picker-unified.png",
};

const VENUE_ACCENTS: Record<string, string> = {
  ora: "#d9ad61",
  avenue: "#d64949",
  "black-tape": "#c9cbd0",
};

// Live operational snapshot per venue (matches the command-network reference).
const VENUE_LIVE_STATS: Record<string, { guests: number; staff: number; capacity: number }> = {
  ora: { guests: 187, staff: 24, capacity: 85 },
  avenue: { guests: 142, staff: 18, capacity: 72 },
  "black-tape": { guests: 96, staff: 14, capacity: 64 },
};

const DEV_FALLBACK_VENUES: VenueData[] = [
  {
    slug: "ora",
    name: "ORA Club Dubai",
    displayName: "ORA",
    subtitle: "Al Habtoor City · Business Bay · Hilton Dubai Al Habtoor City",
    status: "LIVE",
    guests: 187,
    staff: 24,
    capacity: 85,
    accent: "#d9ad61",
    backgroundImage: "/logos/venues/ora.webp.png",
    heroImage: VENUE_HEROES.ora,
  },
  {
    slug: "avenue",
    name: "Avenue Club",
    displayName: "AVENUE",
    subtitle: "Shangri-La Dubai · Sheikh Zayed Road",
    status: "LIVE",
    guests: 142,
    staff: 18,
    capacity: 72,
    accent: "#d64949",
    backgroundImage: "/logos/venues/avenue.webp.png",
    heroImage: VENUE_HEROES.avenue,
  },
  {
    slug: "black-tape",
    name: "Black Tape",
    displayName: "BLACK TAPE",
    subtitle: "Al Habtoor City · Business Bay · Hilton Dubai Al Habtoor City",
    status: "LIVE",
    guests: 96,
    staff: 14,
    capacity: 64,
    accent: "#c9cbd0",
    backgroundImage: "/logos/venues/tape.webp.png",
    heroImage: VENUE_HEROES["black-tape"],
  },
];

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

  if (user.isPlatformOwner) {
    const { data: allVenues } = await serviceRole
      .from("venues")
      .select("slug");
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

  const venueDetails = await Promise.all(
    allowedSlugs.map(async (slug) => {
      const { data: venue } = await serviceRole
        .from("venues")
        .select("id, name, slug, branding, status")
        .eq("slug", slug)
        .single();

      if (!venue) return null;

      const branding = await resolveVenueBranding(slug);
      const brandConfig = getVenueBrand(slug);
      const location = VENUE_LOCATIONS[slug];
      const bgImage = VENUE_BACKGROUNDS[slug];

      const status = venue.status === "active" || venue.status === null || venue.status === undefined
        ? "LIVE" as const
        : "CLOSED" as const;

      return {
        slug: venue.slug,
        name: venue.name,
        displayName: branding?.displayName || brandConfig?.name || venue.name,
        subtitle: location?.subtitle || "",
        status,
        guests: VENUE_LIVE_STATS[slug]?.guests ?? 120,
        staff: VENUE_LIVE_STATS[slug]?.staff ?? 12,
        capacity: VENUE_LIVE_STATS[slug]?.capacity ?? 70,
        accent: branding?.accent || brandConfig?.accent || VENUE_ACCENTS[slug] || "#d8aa55",
        backgroundImage: bgImage || null,
        heroImage: VENUE_HEROES[slug] || null,
      } satisfies VenueData;
    })
  );

  let venues = venueDetails.filter((v): v is VenueData => v !== null);

  if (venues.length === 0 && process.env.NODE_ENV === "development") {
    venues = DEV_FALLBACK_VENUES;
  }

  return (
    <main className="min-h-screen text-white select-none" style={{ backgroundColor: "#070808" }}>
      {/* Premium background: real venue-picker texture + legibility layers */}
      <div className="fixed inset-0 pointer-events-none" aria-hidden="true">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: "url('/logos/Venue_Picker/venue-picker-background.webp')" }}
        />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_0%,rgba(216,170,85,0.05),transparent_55%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_0%_100%,rgba(214,73,73,0.04),transparent_50%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_100%_100%,rgba(201,203,208,0.04),transparent_50%)]" />
        <div className="absolute inset-0 bg-gradient-to-b from-[#070808]/85 via-[#070808]/55 to-[#070808]/90" />
      </div>

      {/* Content */}
      <div className="relative z-10 mx-auto" style={{ maxWidth: "1600px" }}>
        {/* ── Compact Header ── */}
        <header className="flex items-center justify-between" style={{ padding: "28px clamp(24px,4vw,72px) 0" }}>
          <div className="flex items-center">
            <span className="text-2xl font-bold tracking-[0.04em] text-[#d9ad61] leading-none drop-shadow-[0_2px_14px_rgba(217,173,97,0.22)]">
              W&amp;W
            </span>
          </div>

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

        {/* ── Hero Section ── */}
        <div style={{ padding: "36px clamp(24px,4vw,72px) 0" }}>
          <p className="text-[10px] tracking-[0.28em] text-emerald-400/70 font-semibold mb-2">
            MULTI-VENUE COMMAND NETWORK
          </p>
          <h2 className="text-[clamp(28px,3.4vw,44px)] font-bold tracking-[-0.02em] text-[#d9ad61] leading-tight drop-shadow-[0_2px_20px_rgba(217,173,97,0.18)]">
            SELECT VENUE
          </h2>
          <p className="mt-2 text-sm text-gray-400 max-w-xl leading-relaxed">
            Choose a venue to enter live operations.
          </p>
        </div>

        {/* ── Vehicle Grid ── */}
        <div style={{ padding: "32px clamp(24px,4vw,72px) 80px" }}>
          {venues.length > 0 ? (
            <div
              className="grid w-full"
              style={{
                gridTemplateColumns: "repeat(3,minmax(0,1fr))",
                gap: "clamp(18px,2vw,30px)",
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
                  <VenuePickerCard venue={venue} />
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