import { requireUser, loadUserMemberships } from "@/lib/auth/guards";
import { createClient } from "@/lib/supabase/server";
import { resolveVenueBranding } from "@/lib/branding/resolve";
import { GROUP_BRAND } from "@/lib/config/brand";
import Image from "next/image";
import { VenuePickerCard, type VenuePickerVenue } from "@/components/select-venue/VenuePickerCard";

export const dynamic = "force-dynamic";

function getVenueLocation(slug: string): string {
  switch (slug) {
    case "ora":
      return "Al Habtoor City · Business Bay\nHilton Dubai Al Habtoor City";
    case "avenue":
      return "Shangri-La Dubai · Sheikh Zayed Road";
    case "black-tape":
      return "Al Habtoor City · Business Bay\nHilton Dubai Al Habtoor City";
    default:
      return "";
  }
}

function formatLocation(raw: string): string {
  return raw.replace("\n", " · ");
}

export default async function SelectVenuePage() {
  const user = await requireUser();
  const memberships = await loadUserMemberships(user.id);

  const supabase = await createClient();

  let allowedSlugs: string[];
  if (user.isPlatformOwner) {
    const { data: allVenues } = await supabase
      .from("venues")
      .select("slug");
    allowedSlugs = (allVenues || []).map((v: { slug: string }) => v.slug);
  } else {
    allowedSlugs = memberships.venues.map((v) => v.slug);
  }

  const venueDetails = await Promise.all(
    allowedSlugs.map(async (slug) => {
      const { data: venue } = await supabase
        .from("venues")
        .select("id, name, slug, branding")
        .eq("slug", slug)
        .single();

      if (!venue) return null;

      const branding = await resolveVenueBranding(slug);

      return {
        id: venue.id,
        slug: venue.slug,
        displayName: branding?.displayName || venue.name,
        location: formatLocation(getVenueLocation(slug)),
        accent: branding?.accent || "#d8aa55",
        logoPath: branding?.logoPath || null,
        venueRole:
          memberships.venues.find((m) => m.slug === slug)?.venueRole || "member",
      } satisfies VenuePickerVenue;
    })
  );

  const venues = venueDetails.filter((v): v is VenuePickerVenue => v !== null);

  return (
    <main
      className="min-h-screen text-white overflow-x-clip"
      style={{ backgroundColor: "#0a0a0a" }}
    >
      <div className="hidden md:block w-full">
        <div className="relative w-full max-w-[1680px] mx-auto" style={{ aspectRatio: "16/9" }}>
          <Image
            src="/logos/Venue_Picker/venue-picker-background.webp"
            alt=""
            fill
            priority
            sizes="100vw"
            className="object-contain"
            aria-hidden="true"
          />

          {venues.length > 0 && (
            <div
              className="absolute grid grid-cols-3"
              style={{
                left: "3.8%",
                right: "3.4%",
                top: "20.4%",
                bottom: "7.7%",
                gap: "1.6%",
              }}
            >
              {venues.map((venue, index) => (
                <VenuePickerCard
                  key={venue.slug}
                  venue={venue}
                  variant="desktop"
                  index={index}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="md:hidden px-4 py-6">
        {venues.length > 0 ? (
          <div className="flex flex-col gap-4">
            {venues.map((venue, index) => (
              <VenuePickerCard
                key={venue.slug}
                venue={venue}
                variant="mobile"
                index={index}
              />
            ))}
          </div>
        ) : (
          <div className="text-center text-gray-400 py-12">
            <p>No venues assigned. Please contact your administrator.</p>
          </div>
        )}
      </div>

      <div className="text-center text-xs text-gray-500 mt-8 px-4">
        <p>{GROUP_BRAND.poweredBy}</p>
      </div>
    </main>
  );
}
