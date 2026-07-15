"use client";

import { useMemo, useState, useCallback, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { createBrowserClient } from "@supabase/ssr";
import { CommandSidebar } from "@/components/layout/CommandSidebar";
import { CommandHeader } from "@/components/layout/CommandHeader";
import { NightSessionStrip, CommandMetric } from "@/components/command/NightSessionStrip";
import { VenuePulse } from "@/components/command/VenuePulse";
import { ActionQueue } from "@/components/command/ActionQueue";
import { VipArrivalRunway } from "@/components/command/VipArrivalRunway";
import { StaffDeployment } from "@/components/command/StaffDeployment";

const money = (n: number) => `AED ${new Intl.NumberFormat("en-US").format(n)}`;

export default function VenueCommandPage() {
  const params = useParams();
  const router = useRouter();
  const venueSlug = (params?.venueSlug as string) || "ora";
  
  const [active, setActive] = useState("command");
  const [panel, setPanel] = useState<"alerts" | "quick" | null>(null);
  const [toast, setToast] = useState("");
  const [query, setQuery] = useState("");

  const [isLoading, setIsLoading] = useState(true);
  const [venue, setVenue] = useState<any>(null);

  const supabase = useMemo(
    () =>
      createBrowserClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
      ),
    []
  );

  useEffect(() => {
    async function loadData() {
      try {
        const { data: venueData } = await supabase
          .from("venues")
          .select("*")
          .eq("slug", venueSlug)
          .single();

        if (venueData) {
          setVenue(venueData);
        } else {
          router.replace("/no-access");
        }
      } finally {
        setIsLoading(false);
      }
    }
    void loadData();
  }, [venueSlug, router, supabase]);

  const act = useCallback((message: string) => {
    setToast(message);
    setTimeout(() => setToast(""), 2600);
  }, []);

  function pageTitle(page: string): string {
    const titles: Record<string, string> = {
      command: "Tonight Command",
      calendar: "Venue Calendar",
      reservations: "Reservations",
      floor: "Floor & Tables",
      guests: "Venue Guests",
      staff: "Venue Staff",
      promoters: "Promoter Activity",
      approvals: "Approval Center",
      incidents: "Incident Command",
      social: "Social Command",
      reports: "Performance Reports",
      settings: "Venue Settings",
    };
    return titles[page] || page;
  }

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

  const accentColor = venue.branding?.color || "#d8aa55";

  return (
    <main className="app-shell" style={{ "--accent": accentColor } as React.CSSProperties}>
      <CommandSidebar
        venue={venue.id}
        onVenueChange={() => {}}
        active={active}
        onNavChange={setActive}
      />

      <section className="workspace md:ml-[280px]">
        <CommandHeader
          title={pageTitle(active)}
          subtitle={`${venue.name.toUpperCase()} · VENUE COMMAND`}
          query={query}
          onQueryChange={setQuery}
          onAlertsClick={() => setPanel("alerts")}
          onQuickActionClick={() => setPanel("quick")}
        />

        {active === "command" && (
          <div className="page command-page p-4 md:p-8">
            <NightSessionStrip
              night={{ event: "Regular Night", date: new Date().toISOString(), occupancy: 0, guests: 0, revenue: 0, target: 0, tablesActive: 0, tablesTotal: 0, tablesPending: 0, staffPresent: 0, staffTotal: 0, staffLate: 0, staffAbsent: 0 }}
              onManageClick={() => act("Night session controls opened")}
            />

            <div className="metric-grid mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-4">
              <CommandMetric
                label="LIVE OCCUPANCY"
                value="0%"
                subtitle="0 guests inside"
                trend="up"
              />
              <CommandMetric
                label="TONIGHT REVENUE"
                value={money(0)}
                subtitle="0% of target"
                trend="up"
              />
              <CommandMetric
                label="TABLES"
                value="0/0"
                subtitle="0 arrivals pending"
              />
              <CommandMetric
                label="STAFF ON FLOOR"
                value="0/0"
                subtitle="0 late · 0 absent"
                trend="warn"
              />
            </div>

            <div className="command-grid mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-4">
              <VenuePulse act={act} />
              <ActionQueue act={act} />
              <VipArrivalRunway act={act} />
              <StaffDeployment act={act} />
            </div>
          </div>
        )}

        {active !== "command" && (
          <div className="page p-4 md:p-8">
            <div className="empty rounded border border-dashed border-[#333] p-12 text-center">
              <h2 className="text-xl font-bold">{pageTitle(active)} coming soon</h2>
              <p className="mt-2 text-gray-400">This section is being connected to Supabase.</p>
            </div>
          </div>
        )}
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
        <div className="drawer-body p-6 text-gray-300">
          {type === "alerts" && <p>Alerts - coming soon</p>}
          {type === "quick" && <p>Quick actions - coming soon</p>}
        </div>
      </aside>
    </div>
  );
}
