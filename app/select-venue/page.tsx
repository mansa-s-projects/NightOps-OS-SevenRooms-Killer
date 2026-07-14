import { requireUser, loadUserMemberships } from "@/lib/auth/guards";
import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { GROUP_BRAND } from "@/lib/config/brand";
import { resolveVenueBranding } from "@/lib/branding/resolve";

export default async function SelectVenuePage() {
  const user = await requireUser();
  const memberships = await loadUserMemberships(user.id);

  // Should have multiple venues to show this page
  if (memberships.venues.length < 2) {
    // Redirect to single venue or no-access
    if (memberships.venues.length === 1) {
      const venueSlug = memberships.venues[0].slug;
      // This would normally redirect, but we're showing the page anyway
    }
  }

  const supabase = await createClient();

  // Fetch full venue details for the user's accessible venues
  const venueDetails = await Promise.all(
    memberships.venues.map(async (vm) => {
      const { data: venue } = await supabase
        .from("venues")
        .select("id, name, slug, branding")
        .eq("slug", vm.slug)
        .single();

      const branding = await resolveVenueBranding(vm.slug);

      return {
        ...vm,
        venue,
        branding,
      };
    })
  );

  return (
    <main
      className="min-h-screen text-white"
      style={{ backgroundColor: "#0a0a0a" }}
    >
      <div className="max-w-6xl mx-auto px-4 py-12">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="flex justify-center mb-4">
            <img
              src={GROUP_BRAND.markLogo}
              alt={GROUP_BRAND.shortName}
              className="h-12 w-12"
              onError={(e) => {
                const target = e.target as HTMLImageElement;
                target.style.display = "none";
              }}
            />
          </div>
          <h1 className="text-3xl font-bold mb-2">Select a Venue</h1>
          <p className="text-gray-400">
            You have access to multiple venues. Choose one to continue.
          </p>
        </div>

        {/* Venue Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {venueDetails.map((vm) => {
            const branding = vm.branding;
            const accent = branding?.accent || "#d8aa55";

            return (
              <Link
                key={vm.slug}
                href={`/v/${vm.slug}/command`}
                className="p-6 bg-gray-800 rounded-lg border border-gray-700 hover:border-[#d8aa55] transition-colors block group"
                style={{ borderColor: accent }}
              >
                <div className="mb-4">
                  <h3 className="text-xl font-bold group-hover:text-[#d8aa55] transition-colors">
                    {branding?.displayName || vm.venue?.name}
                  </h3>
                  <p className="text-gray-400 text-sm">
                    Role: {vm.venueRole}
                  </p>
                </div>

                <div className="space-y-2 mb-4 text-sm text-gray-300">
                  <div>
                    Status:{" "}
                    <span className="text-green-400">Operational</span>
                  </div>
                  <div>
                    Short Code:{" "}
                    <span style={{ color: accent }}>
                      {branding?.shortCode || "—"}
                    </span>
                  </div>
                </div>

                <div
                  className="py-2 px-4 rounded font-medium text-center group-hover:opacity-80 transition-opacity"
                  style={{ backgroundColor: accent, color: "#000" }}
                >
                  Enter Venue →
                </div>
              </Link>
            );
          })}
        </div>

        {/* Empty State */}
        {venueDetails.length === 0 && (
          <div className="text-center text-gray-400">
            <p>No venues assigned. Please contact your administrator.</p>
          </div>
        )}

        {/* Footer */}
        <div className="text-center text-xs text-gray-500 mt-12">
          <p>{GROUP_BRAND.poweredBy}</p>
        </div>
      </div>
    </main>
  );
}
