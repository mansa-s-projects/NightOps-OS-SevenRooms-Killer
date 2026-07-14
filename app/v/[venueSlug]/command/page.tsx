"use client";

import { useMemo, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import { CommandSidebar } from "@/components/layout/CommandSidebar";
import { CommandHeader } from "@/components/layout/CommandHeader";
import { NightSessionStrip, CommandMetric } from "@/components/command/NightSessionStrip";
import { VenuePulse } from "@/components/command/VenuePulse";
import { ActionQueue } from "@/components/command/ActionQueue";
import { VipArrivalRunway } from "@/components/command/VipArrivalRunway";
import { StaffDeployment } from "@/components/command/StaffDeployment";

import { venues, nights, reservations } from "@/lib/demo-data";
import type { VenueKey } from "@/lib/types";

const money = (n: number) => `AED ${new Intl.NumberFormat("en-US").format(n)}`;

export default function VenueCommandPage() {
  const params = useParams();
  const venueSlug = (params?.venueSlug as string) || "ora";
  
  // Map slug to venue key
  const venueMap: Record<string, VenueKey> = {
    ora: "ora",
    avenue: "avenue",
    tape: "tape",
  };
  const venueKey = venueMap[venueSlug] || "ora";

  const [active, setActive] = useState("command");
  const [panel, setPanel] = useState<"alerts" | "quick" | null>(null);
  const [toast, setToast] = useState("");
  const [query, setQuery] = useState("");

  const current = venues[venueKey];
  const night = nights[venueKey];

  const filteredReservations = useMemo(
    () =>
      reservations.filter(
        (r) =>
          r.venue === venueKey &&
          `${r.guest} ${r.phone} ${r.source}`
            .toLowerCase()
            .includes(query.toLowerCase())
      ),
    [venueKey, query]
  );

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

  return (
    <main className="app-shell" style={{ "--accent": current.accent } as React.CSSProperties}>
      <CommandSidebar
        venue={venueKey}
        onVenueChange={() => {}} // Venue is fixed in this view
        active={active}
        onNavChange={setActive}
      />

      <section className="workspace">
        <CommandHeader
          title={pageTitle(active)}
          subtitle={`${current.name.toUpperCase()} · VENUE COMMAND`}
          query={query}
          onQueryChange={setQuery}
          onAlertsClick={() => setPanel("alerts")}
          onQuickActionClick={() => setPanel("quick")}
        />

        {active === "command" && (
          <div className="page command-page">
            <NightSessionStrip
              night={night}
              onManageClick={() => act("Night session controls opened")}
            />

            <div className="metric-grid">
              <CommandMetric
                label="LIVE OCCUPANCY"
                value={`${night.occupancy}%`}
                subtitle={`${night.guests} guests inside`}
                trend="up"
              />
              <CommandMetric
                label="TONIGHT REVENUE"
                value={money(night.revenue)}
                subtitle={`${night.target}% of target`}
                trend="up"
              />
              <CommandMetric
                label="TABLES"
                value={`${night.tablesActive}/${night.tablesTotal}`}
                subtitle={`${night.tablesPending} arrivals pending`}
              />
              <CommandMetric
                label="STAFF ON FLOOR"
                value={`${night.staffPresent}/${night.staffTotal}`}
                subtitle={`${night.staffLate} late · ${night.staffAbsent} absent`}
                trend="warn"
              />
            </div>

            <div className="command-grid">
              <VenuePulse act={act} />
              <ActionQueue act={act} />
              <VipArrivalRunway act={act} />
              <StaffDeployment act={act} />
            </div>
          </div>
        )}

        {active !== "command" && (
          <div className="page">
            <div className="empty">
              <h2>{pageTitle(active)} coming soon</h2>
              <p>This page is being built</p>
            </div>
          </div>
        )}
      </section>

      {panel && <DrawerPlaceholder type={panel} close={() => setPanel(null)} act={act} />}
      {toast && <div className="toast">✓ {toast}</div>}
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
    <div className="drawer-backdrop" onClick={close}>
      <aside className="drawer" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-head">
          <div>
            <span className="eyebrow">NIGHTOPS VENUE</span>
            <h2>{type === "alerts" ? "Notification center" : "Quick action"}</h2>
          </div>
          <button onClick={close}>×</button>
        </div>
        <div className="drawer-body">
          {type === "alerts" && <p>Alerts - coming soon</p>}
          {type === "quick" && <p>Quick actions - coming soon</p>}
        </div>
      </aside>
    </div>
  );
}
