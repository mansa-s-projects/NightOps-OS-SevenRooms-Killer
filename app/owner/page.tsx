"use client";

import { useEffect, useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { createBrowserClient } from "@supabase/ssr";
import { getUserAuthState } from "@/lib/auth-helpers";

interface VenueData {
  id: string;
  name: string;
  slug: string;
  branding: { color?: string } | null;
  settings: Record<string, unknown> | null;
}

export default function OwnerDashboard() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(true);
  const [isOwner, setIsOwner] = useState(false);
  const [venues, setVenues] = useState<VenueData[]>([]);
  const [totalStaff, setTotalStaff] = useState(0);

  const supabase = useMemo(
    () =>
      createBrowserClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL || "https://placeholder-url.supabase.co",
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "placeholder-anon-key"
      ),
    []
  );

  useEffect(() => {
    async function initData() {
      try {
        const authState = await getUserAuthState();

        if (!authState.isOwner) {
          router.replace("/select-venue");
          return;
        }

        setIsOwner(true);

        // Get current user
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
          router.replace("/auth/login");
          return;
        }

        // Get user's organization memberships to filter venues
        const { data: orgMemberships } = await supabase
          .from("memberships")
          .select("organization_id")
          .eq("user_id", user.id)
          .eq("active", true);

        const orgIds = (orgMemberships || []).map((m: any) => m.organization_id);

        // Only fetch venues for organizations user belongs to
        let venuesQuery = supabase.from("venues").select("*");
        if (orgIds.length > 0) {
          venuesQuery = venuesQuery.in("organization_id", orgIds);
        } else {
          // User has no organization memberships
          venuesQuery = venuesQuery.eq("organization_id", "00000000-0000-0000-0000-000000000000"); // Impossible ID
        }

        const [venuesRes, staffRes] = await Promise.all([
          venuesQuery,
          supabase.from("venue_memberships").select("id", { count: "exact" })
        ]);

        if (venuesRes.data) setVenues(venuesRes.data as VenueData[]);
        if (staffRes.count) setTotalStaff(staffRes.count);
      } finally {
        setIsLoading(false);
      }
    }

    void initData();
  }, [router, supabase]);

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#070808] text-white">
        <div className="text-center">
          <div className="mb-4 h-12 w-12 animate-spin rounded-full border-4 border-[#d8aa55] border-t-transparent" />
          <p className="text-gray-400">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  if (!isOwner) return null;

  return (
    <div className="min-h-screen bg-[#070808] text-white">
      <header className="border-b border-[#202424] bg-[#0a0c0c] px-4 py-4 md:px-8 md:py-6">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <h1 className="text-2xl font-bold text-[#d8aa55] md:text-3xl">
                Owner Dashboard
              </h1>
              <p className="mt-1 text-xs text-gray-400 md:text-sm">
                Multi-venue management & oversight
              </p>
            </div>
            <div className="flex flex-wrap gap-2 md:gap-3">
              <button className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded border border-[#444] bg-transparent px-4 py-2 text-sm text-gray-300 hover:border-[#d8aa55] hover:text-[#d8aa55]">
                Settings
              </button>
              <button 
                onClick={async () => {
                  await supabase.auth.signOut();
                  router.push('/auth/login');
                }}
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded border border-[#444] bg-transparent px-4 py-2 text-sm text-gray-300 hover:border-red-500 hover:text-red-500"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="px-4 py-6 md:px-8 md:py-12">
        <div className="mx-auto max-w-7xl">
          <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 md:mb-12 md:grid-cols-4 md:gap-6">
            <div className="rounded-lg border border-[#202424] bg-[#0d0f0f] p-4 md:p-6">
              <div className="text-sm text-gray-400">Total Venues</div>
              <div className="mt-2 text-2xl font-bold text-white md:text-3xl">
                {venues.length}
              </div>
              <div className="mt-1 text-xs text-green-400">
                Active on platform
              </div>
            </div>

            <div className="rounded-lg border border-[#202424] bg-[#0d0f0f] p-4 md:p-6">
              <div className="text-sm text-gray-400">Staff Members</div>
              <div className="mt-2 text-2xl font-bold text-white md:text-3xl">
                {totalStaff}
              </div>
              <div className="mt-1 text-xs text-gray-500">
                Across all venues
              </div>
            </div>

            <div className="rounded-lg border border-[#202424] bg-[#0d0f0f] p-4 md:p-6">
              <div className="text-sm text-gray-400">Total Revenue</div>
              <div className="mt-2 text-2xl font-bold text-[#d8aa55] md:text-3xl">
                $0
              </div>
              <div className="mt-1 text-xs text-gray-500">
                Live POS connection pending
              </div>
            </div>

            <div className="rounded-lg border border-[#202424] bg-[#0d0f0f] p-4 md:p-6">
              <div className="text-sm text-gray-400">Live Guests</div>
              <div className="mt-2 text-2xl font-bold text-white md:text-3xl">
                0
              </div>
              <div className="mt-1 text-xs text-gray-500">
                No active reservations
              </div>
            </div>
          </div>

          <div className="mb-8">
            <h2 className="mb-4 text-lg font-bold text-white md:mb-6 md:text-xl">All Venues</h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-6">
              {venues.map((venue) => {
                const color = venue.branding?.color || "#d8aa55";
                return (
                  <div
                    key={venue.id}
                    className="flex flex-col rounded-lg border border-[#202424] bg-[#0d0f0f] p-4 hover:border-[#d8aa55]/50 md:p-6"
                  >
                    <div className="mb-4 flex items-start justify-between">
                      <div>
                        <h3
                          className="text-lg font-bold md:text-xl"
                          style={{ color }}
                        >
                          {venue.name}
                        </h3>
                        <div
                          className="mt-1 inline-block rounded-full px-2 py-1 text-xs font-medium"
                          style={{
                            backgroundColor: `${color}20`,
                            color: color,
                          }}
                        >
                          open
                        </div>
                      </div>
                      <button className="flex min-h-[44px] min-w-[44px] items-center justify-center text-gray-400 hover:text-white">
                        ⚙️
                      </button>
                    </div>

                    <div className="mt-auto flex gap-2 border-t border-[#202424] pt-4">
                      <button 
                        onClick={() => router.push(`/v/${venue.slug}/command`)}
                        className="flex min-h-[44px] flex-1 items-center justify-center rounded bg-[#1a1a1a] px-2 py-2 text-sm font-medium text-gray-300 hover:bg-[#242424]"
                      >
                        Enter Venue
                      </button>
                    </div>
                  </div>
                );
              })}
              {venues.length === 0 && (
                <div className="col-span-full rounded border border-dashed border-[#333] p-8 text-center text-gray-500">
                  No venues found.
                </div>
              )}
            </div>
          </div>

          <div className="rounded-lg border border-[#202424] bg-[#0d0f0f] p-4 md:p-6">
            <h3 className="mb-4 font-bold text-white">Quick Actions</h3>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 md:gap-3">
              {[
                { icon: "👥", label: "Manage Staff" },
                { icon: "📊", label: "Reports" },
                { icon: "⏱️", label: "Schedules" },
                { icon: "💰", label: "Billing" },
              ].map((action) => (
                <button
                  key={action.label}
                  className="flex min-h-[60px] flex-col items-center justify-center rounded border border-[#333] bg-[#111] p-3 text-center text-sm font-medium text-gray-300 hover:border-[#d8aa55] hover:text-[#d8aa55] md:min-h-[80px]"
                >
                  <div className="text-lg md:text-xl">{action.icon}</div>
                  <div className="mt-1 text-xs">{action.label}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
