/**
 * Centralized venue branding configuration.
 * Every visual element driven by venue identity reads from here.
 */

export interface VenueBrand {
  slug: string;
  name: string;
  fullName: string;
  subtitle: string;
  logo: string;
  accent: string;
  accentRgb: string;
}

export const VENUE_BRANDING: Record<string, VenueBrand> = {
  ora: {
    slug: "ora",
    name: "ORA",
    fullName: "ORA Club Dubai",
    subtitle: "VENUE COMMAND",
    logo: "/logos/venues/ora.webp.png",
    accent: "#d9ad61",
    accentRgb: "217, 173, 97",
  },
  avenue: {
    slug: "avenue",
    name: "AVENUE",
    fullName: "Avenue Club",
    subtitle: "VENUE COMMAND",
    logo: "/logos/venues/avenue.webp.png",
    accent: "#d64949",
    accentRgb: "214, 73, 73",
  },
  "black-tape": {
    slug: "black-tape",
    name: "BLACK TAPE",
    fullName: "Black Tape",
    subtitle: "VENUE COMMAND",
    logo: "/logos/venues/tape.webp.png",
    accent: "#c9cbd0",
    accentRgb: "201, 203, 208",
  },
};

export function getVenueBrand(slug: string): VenueBrand {
  return VENUE_BRANDING[slug] || VENUE_BRANDING.ora;
}

export function isVenueActive(slug: string): boolean {
  return slug === "ora";
}

export function getActiveVenues(): VenueBrand[] {
  return [VENUE_BRANDING.ora];
}
