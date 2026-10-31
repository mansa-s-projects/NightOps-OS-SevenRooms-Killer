import { requireUser, requireOrganizationMembership } from "@/lib/auth/guards";
import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { GROUP_BRAND } from "@/lib/config/brand";

/**
 * W&W Group Gateway: entry point for organization-level users.
 * Shows Group Command card + accessible venue cards.
 */
export default async function GatewayPage() {
  const user = await requireUser();
  const supabase = await createClient();

  // Fetch the W&W organization (TODO: make org ID configurable)
  // For now, using slug — in production, should be passed via config or env
  const { data: org } = await supabase
    .from("organizations")
    .select("id")
    .eq("slug", "w-and-w")
    .single();

  if (!org) {
    return (
      <div className="text-center text-red-400">
        Organization not found. Please contact support.
      </div>
    );
  }

  await requireOrganizationMembership(org.id);

  // Fetch venues
  const { data: venues } = await supabase
    .from("venues")
    .select("id, name, slug, branding")
    .eq("organization_id", org.id)
    .order("name");

  return (
    <main className="min-h-screen bg-gray-900 text-white">
      <div className="max-w-6xl mx-auto px-4 py-12">
        {/* Header */}
        <div className="mb-12">
          <h1 className="text-4xl font-bold mb-2">Group Operations Gateway</h1>
          <p className="text-gray-400">
            Welcome, {user.email}. Manage all venues and group-level operations.
          </p>
        </div>

        {/* Group Command Card */}
        <div className="mb-12 p-6 bg-gray-800 rounded-lg border border-gray-700 hover:border-[#d8aa55] transition-colors">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold mb-2">Group Command</h2>
              <p className="text-gray-400 text-sm">
                Consolidated operations across all venues
              </p>
            </div>
            <Link
              href="/owner/command"
              className="px-4 py-2 rounded font-medium transition-colors"
              style={{ backgroundColor: "#d8aa55", color: "#000" }}
            >
              Enter
            </Link>
          </div>
        </div>

        {/* Billing & Payments Card */}
        <div className="mb-12 p-6 bg-gray-800 rounded-lg border border-gray-700 hover:border-[#d8aa55] transition-colors">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold mb-2">Billing &amp; Payments</h2>
              <p className="text-gray-400 text-sm">
                Collect minimum spends and pre-payments via Stripe
              </p>
            </div>
            <Link
              href="/owner/billing"
              className="px-4 py-2 rounded font-medium transition-colors"
              style={{ backgroundColor: "#d8aa55", color: "#000" }}
            >
              Open
            </Link>
          </div>
        </div>

        {/* Venue Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {venues?.map((venue: any) => {
            const branding = venue.branding || {};
            const venueAccent = branding.accent || "#d8aa55";

            return (
              <div
                key={venue.id}
                className="p-6 bg-gray-800 rounded-lg border border-gray-700 hover:border-[#d8aa55] transition-colors"
                style={{ borderColor: venueAccent }}
              >
                <div className="mb-4">
                  <h3 className="text-xl font-bold mb-1">{venue.name}</h3>
                  <p className="text-gray-400 text-sm">Venue Operations</p>
                </div>

                <div className="space-y-2 mb-4 text-sm text-gray-300">
                  <div>Status: <span className="text-green-400">Operational</span></div>
                  <div>Accent: <span style={{ color: venueAccent }}>●</span></div>
                </div>

                <Link
                  href={`/v/${venue.slug}/command`}
                  className="w-full block text-center px-4 py-2 rounded font-medium transition-colors"
                  style={{ backgroundColor: venueAccent, color: "#000" }}
                >
                  Enter Venue
                </Link>
              </div>
            );
          })}
        </div>

        {/* Fallback if no venues */}
        {(!venues || venues.length === 0) && (
          <div className="text-center text-gray-400">
            No venues configured. Please contact your administrator.
          </div>
        )}
      </div>
    </main>
  );
}
