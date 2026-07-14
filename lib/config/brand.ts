/**
 * W&W Group Branding Configuration
 * This serves as the typed fallback/seed-mirror for runtime branding.
 * Database (organization_branding/venue_branding) is the source of truth
 * for live updates; this config provides defaults when DB is unreachable.
 */

export const GROUP_BRAND = {
  name: "W&W Lounge Facilities Management LLC",
  shortName: "W&W",
  primaryLogo: "/W_W/w-w-logo.webp", // safe variant without literal '&' in filename
  markLogo: "/logos/extracted-logos/03-gold-monogram.png",
  accent: "#d8aa55",
  poweredBy: "Powered by NightOps OS",
} as const;

export const VENUE_BRANDS = {
  ora: {
    name: "ORA Club Dubai",
    shortCode: "ORA",
    logo: null, // no ORA-specific asset exists yet — graceful fallback
    accent: "#d9ad61",
    theme: "champagne",
  },
  avenue: {
    name: "Avenue Club",
    shortCode: "AVE",
    logo: "/logos/extracted-logos/02-avenue-club.png",
    accent: "#d64949",
    theme: "crimson",
  },
  "black-tape": {
    name: "Black Tape",
    shortCode: "BT",
    logo: "/logos/extracted-logos/01-tape-dubai.png",
    accent: "#c9cbd0",
    theme: "silver",
  },
} as const;

export function getVenueBrand(slug: string | null | undefined) {
  if (!slug) return null;
  return VENUE_BRANDS[slug as keyof typeof VENUE_BRANDS] ?? null;
}

export type VenueBrand = ReturnType<typeof getVenueBrand>;
