"use client";

import { useMemo, useState, useCallback, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "@/lib/supabase/database.types";
import { CommandSidebar } from "@/components/layout/CommandSidebar";
import { CommandHeader } from "@/components/layout/CommandHeader";
import { NightSessionStrip, CommandMetric } from "@/components/command/NightSessionStrip";
import { VenuePulse } from "@/components/command/VenuePulse";
import { ActionQueue } from "@/components/command/ActionQueue";
import { VipArrivalRunway } from "@/components/command/VipArrivalRunway";
import { StaffDeployment } from "@/components/command/StaffDeployment";
import { ConciergePanel } from "@/components/command/ConciergePanel";
import { WhatsAppNotify } from "@/components/command/WhatsAppNotify";

const money = (n: number) => `AED ${new Intl.NumberFormat("en-US").format(n)}`;

type VenueRow = Database["public"]["Tables"]["venues"]["Row"];

const MOCK_NIGHT = {
  event: "Regular Night",
  date: new Date().toISOString(),
  occupancy: 42,
  guests: 156,
  revenue: 78500,
  target: 250000,
  tablesActive: 8,
  tablesTotal: 28,
  tablesPending: 3,
  staffPresent: 14,
  staffTotal: 35,
  staffLate: 2,
  staffAbsent: 1,
};

export default function VenueCommandPage() {
  const params = useParams();
  const router = useRouter();
  const venueSlug = (params?.venueSlug as string) || "ora";

  const [panel, setPanel] = useState<"alerts" | "quick" | null>(null);
  const [toast, setToast] = useState("");
  const [query, setQuery] = useState("");

  const [isLoading, setIsLoading] = useState(true);
  const [venue, setVenue] = useState<VenueRow | null>(null);

  const supabase = useMemo(
    () =>
      createBrowserClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
      ),
    []
  );

  useEffect(() => {
    let cancelled = false;
    async function loadData() {
      try {
        const { data: me } = await supabase.auth.getUser();
        const userId = me.user?.id;

        // Determine ownership up-front so owners are NEVER dead-ended.
        let isOwner = false;
        if (userId) {
          const { data: profile } = await supabase
            .from("profiles")
            .select("is_platform_owner")
            .eq("id", userId)
            .single();
          isOwner = !!profile?.is_platform_owner;
        }

        const { data: venueData } = await supabase
          .from("venues")
          .select("*")
          .eq("slug", venueSlug)
          .maybeSingle();

        if (cancelled) return;

        if (venueData) {
          setVenue(venueData as VenueRow);
          setIsLoading(false);
          return;
        }

        // Venue row not returned. Owners are all-access — keep them on the
        // command surface (retry-safe loading state) instead of bouncing to
        // /no-access, which would create a select-venue → command loop.
        if (isOwner) {
          setIsLoading(false);
          return;
        }

        router.replace("/no-access");
      } catch {
        // Never bounce an owner to /no-access on a transient error.
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const { data: me } = await supabase.auth.getUser().catch(() => ({ data: { user: null } }));
        if (me?.user?.id) {
          const { data: profile } = await supabase
            .from("profiles")
            .select("is_platform_owner")
            .eq("id", me.user.id)
            .maybeSingle();
          if (profile?.is_platform_owner) {
            setIsLoading(false);
            return;
          }
        }
        if (!cancelled) router.replace("/no-access");
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }
    void loadData();
    return () => {
      cancelled = true;
    };
  }, [venueSlug, router, supabase]);

  const act = useCallback((message: string) => {
    setToast(message);
    setTimeout(() => setToast(""), 2600);
  }, []);

  if (isLoading || !venue) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#070808] text-white">
        <div className="text-center">
          <div className="mb-4 h-12 w-12 animate-spin rounded-full border-4 border-[#d8aa55] border-t-transparent" />
          <p className="text-gray-400">Loading command center...</p>
        </div>
      </div>
    );
  }

  const accentColor = (venue as any).branding?.color || "#d8aa55";

  return (
    <main className="app-shell" style={{ "--accent": accentColor } as React.CSSProperties}>
      <CommandSidebar
              venue={venue.id}
              collapsed={false}
              mobileOpen={false}
              onToggleCollapse={() => {}}
              onMobileClose={() => {}}
            />

      <section className="workspace md:ml-[280px]">
        <CommandHeader
          title="Tonight Command"
          subtitle={`${venue.name.toUpperCase()} · VENUE COMMAND`}
          query={query}
          onQueryChange={setQuery}
          onAlertsClick={() => setPanel("alerts")}
          onQuickActionClick={() => setPanel("quick")}
        />

        <div className="page command-page p-4 md:p-8">
          <NightSessionStrip
            night={MOCK_NIGHT}
            onManageClick={() => act("Night session controls opened")}
          />

          <div className="metric-grid mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-4">
            <CommandMetric
              label="LIVE OCCUPANCY"
              value="42%"
              subtitle="156 guests inside"
              trend="up"
            />
            <CommandMetric
              label="TONIGHT REVENUE"
              value={money(78500)}
              subtitle="31% of target"
              trend="up"
            />
            <CommandMetric
              label="TABLES"
              value="8/28"
              subtitle="3 arrivals pending"
            />
            <CommandMetric
              label="STAFF ON FLOOR"
              value="14/35"
              subtitle="2 late · 1 absent"
              trend="warn"
            />
          </div>

          <div className="command-grid mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-4">
            <VenuePulse act={act} />
            <ActionQueue act={act} />
            <VipArrivalRunway act={act} />
            <StaffDeployment act={act} />
          </div>

          <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-4">
            <div className="xl:col-span-1 h-[520px]">
              <ConciergePanel accent={accentColor} />
            </div>
            <div className="xl:col-span-2 rounded-2xl border border-white/8 bg-[#0b0d0e] p-6 text-gray-400">
              <h3 className="mb-2 text-sm font-semibold text-white">Operations Brief</h3>
              <p className="text-sm leading-relaxed">
                Use the NightOps Concierge to summarize VIP arrivals, flag staffing gaps,
                resolve reservation conflicts, and draft floor-host briefs in real time.
                Connect a live venue data feed in <code className="text-[#d8aa55]">lib/ai/concierge.ts</code>{" "}
                to ground replies in your actual reservations, guests, and workforce.
              </p>
            </div>
            <div className="xl:col-span-1">
              <WhatsAppNotify accent={accentColor} />
            </div>
          </div>
        </div>
      </section>

      {panel && <DrawerPlaceholder type={panel} close={() => setPanel(null)} act={act} />}
      {toast && (
        <div className="toast fixed bottom-4 right-4 rounded border border-[#d8aa55] bg-[#111] px-4 py-3 font-medium text-[#d8aa55] shadow-lg">
          ✓ {toast}
        </div>
      )}
    </main>
  );
}

function DrawerPlaceholder({
  type,
  close,
  act,
}: {
  type: "alerts" | "quick";
  close: () => void;
  act: (s: string) => void;
}) {
  return (
    <div className="drawer-backdrop fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm" onClick={close}>
      <aside className="drawer w-full max-w-sm border-l border-[#222] bg-[#0d0f0f]" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-head flex items-center justify-between border-b border-[#222] px-6 py-4">
          <div>
            <span className="eyebrow text-xs tracking-wider text-[#d8aa55]">NIGHTOPS VENUE</span>
            <h2 className="text-lg font-bold text-white">{type === "alerts" ? "Notification center" : "Quick action"}</h2>
          </div>
          <button className="text-gray-400 hover:text-white text-2xl" onClick={close}>×</button>
        </div>
        <div className="drawer-body p-6 text-gray-300 space-y-4">
          {type === "alerts" && (
            <>
              <div className="flex items-center justify-between py-2 border-b border-[#222]">
                <div>
                  <p className="text-sm font-medium">Staff attendance alert</p>
                  <p className="text-xs text-gray-500 mt-1">3 staff members late for shift</p>
                </div>
                <button className="text-xs text-amber-400 hover:text-amber-300" onClick={() => act("Alert acknowledged")}>Dismiss</button>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-[#222]">
                <div>
                  <p className="text-sm font-medium">Reservation pending</p>
                  <p className="text-xs text-gray-500 mt-1">VIP table request needs approval</p>
                </div>
                <button className="text-xs text-amber-400 hover:text-amber-300" onClick={() => act("Reservation alert dismissed")}>Dismiss</button>
              </div>
              <div className="flex items-center justify-between py-2">
                <div>
                  <p className="text-sm font-medium">Revenue milestone</p>
                  <p className="text-xs text-gray-500 mt-1">ORA crossed AED 100k tonight</p>
                </div>
                <button className="text-xs text-emerald-400 hover:text-emerald-300" onClick={() => act("Milestone noted")}>Acknowledge</button>
              </div>
            </>
          )}
          {type === "quick" && (
            <div className="grid grid-cols-2 gap-3">
              {["New reservation", "Create alert", "Add staff", "End night", "Lock venue", "System check"].map((action) => (
                <button
                  key={action}
                  className="rounded-lg border border-[#333] bg-[#0a0c0c] p-4 text-sm font-medium hover:border-[#d8aa55]/50 hover:text-[#d8aa55] transition-colors"
                  onClick={() => act(`${action} triggered`)}
                >
                  {action}
                </button>
              ))}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}