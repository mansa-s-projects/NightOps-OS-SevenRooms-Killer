import "server-only";
import { createClient } from "@/lib/supabase/server";
import { GROUP_BRAND, getVenueBrand } from "@/lib/config/brand";

export interface OrganizationBrandingData {
  displayName: string;
  shortName: string;
  primaryLogoPath: string | null;
  markLogoPath: string | null;
  accent: string;
  poweredBy: string;
}

export interface VenueBrandingData {
  displayName: string;
  shortCode: string;
  logoPath: string | null;
  accent: string;
  theme: string | null;
}

/**
 * Resolve organization branding, falling back to GROUP_BRAND config if DB row/column is null.
 * Graceful per-field coalesce, not all-or-nothing.
 */
export async function resolveOrganizationBranding(
  orgId: string
): Promise<OrganizationBrandingData> {
  const supabase = await createClient();

  const { data: dbBranding } = await supabase
    .from("organization_branding")
    .select(
      "display_name,short_name,primary_logo_path,mark_logo_path,accent,secondary_attribution"
    )
    .eq("organization_id", orgId)
    .single();

  return {
    displayName: dbBranding?.display_name ?? GROUP_BRAND.name,
    shortName: dbBranding?.short_name ?? GROUP_BRAND.shortName,
    primaryLogoPath: dbBranding?.primary_logo_path ?? GROUP_BRAND.primaryLogo,
    markLogoPath: dbBranding?.mark_logo_path ?? GROUP_BRAND.markLogo,
    accent: dbBranding?.accent ?? GROUP_BRAND.accent,
    poweredBy: dbBranding?.secondary_attribution ?? GROUP_BRAND.poweredBy,
  };
}

/**
 * Resolve venue branding by slug, falling back to VENUE_BRANDS config.
 */
export async function resolveVenueBranding(
  venueSlug: string
): Promise<VenueBrandingData | null> {
  const supabase = await createClient();

  const { data: venue } = await supabase
    .from("venues")
    .select("id")
    .eq("slug", venueSlug)
    .single();

  if (!venue) {
    // Fall back to config
    const configBrand = getVenueBrand(venueSlug);
    return configBrand
      ? {
          displayName: configBrand.name,
          shortCode: configBrand.shortCode,
          logoPath: configBrand.logo,
          accent: configBrand.accent,
          theme: configBrand.theme,
        }
      : null;
  }

  const { data: dbBranding } = await supabase
    .from("venue_branding")
    .select(
      "display_name,short_code,logo_path,accent,theme"
    )
    .eq("venue_id", venue.id)
    .single();

  const configBrand = getVenueBrand(venueSlug);

  return {
    displayName: dbBranding?.display_name ?? configBrand?.name ?? venueSlug,
    shortCode: dbBranding?.short_code ?? configBrand?.shortCode ?? "—",
    logoPath: dbBranding?.logo_path ?? configBrand?.logo ?? null,
    accent: dbBranding?.accent ?? configBrand?.accent ?? "#d8aa55",
    theme: dbBranding?.theme ?? configBrand?.theme ?? null,
  };
}
