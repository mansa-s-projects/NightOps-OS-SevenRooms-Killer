"use client";

import { useMemo, useState, useCallback } from "react";
import { CommandSidebar } from "@/components/layout/CommandSidebar";
import { CommandHeader } from "@/components/layout/CommandHeader";
import { NightSessionStrip, CommandMetric } from "@/components/command/NightSessionStrip";
import { VenuePulse } from "@/components/command/VenuePulse";
import { ActionQueue } from "@/components/command/ActionQueue";
import { VipArrivalRunway } from "@/components/command/VipArrivalRunway";
import { StaffDeployment } from "@/components/command/StaffDeployment";
import { GroupCalendar } from "@/components/command/GroupCalendar";
import { WorkforceCommand } from "@/components/command/WorkforceCommand";
import { FloorAndTables } from "@/components/command/FloorAndTables";
import { ReservationsCommand } from "@/components/command/ReservationsCommand";
import { GuestIntelligence } from "@/components/command/GuestIntelligence";
import { PromoterCommand } from "@/components/command/PromoterCommand";
import { ApprovalCenter } from "@/components/command/ApprovalCenter";
import { IncidentCommand } from "@/components/command/IncidentCommand";
import { SocialCommand } from "@/components/command/SocialCommand";
import { PerformanceReports } from "@/components/command/PerformanceReports";
import { WhiteLabelControl } from "@/components/command/WhiteLabelControl";

import { venues, nights, alerts, reservations, staff, approvals, promoterRows, calendarEvents, socialRows } from "@/lib/demo-data";
import type { VenueKey } from "@/lib/types";

const money = (n: number) => `AED ${new Intl.NumberFormat("en-US").format(n)}`;

const nav = [
  ["command", "Command", "⌁"],
  ["calendar", "Calendar", "□"],
  ["reservations", "Reservations", "◇"],
  ["floor", "Floor & Tables", "▦"],
  ["guests", "Guest Intelligence", "◉"],
  ["staff", "Staff", "♙"],
  ["promoters", "Promoters", "↗"],
  ["approvals", "Approvals", "✓"],
  ["incidents", "Incidents", "△"],
  ["social", "Social Command", "◎"],
  ["reports", "Reports", "▥"],
  ["white-label", "White Label", "✦"],
];

export default function OwnerPage() {
  const [venue, setVenue] = useState<VenueKey>("group");
  const [active, setActive] = useState("command");
  const [panel, setPanel] = useState<"alerts" | "quick" | null>(null);
  const [toast, setToast] = useState("");
  const [query, setQuery] = useState("");

  const current = venues[venue];
  const night = nights[venue];
  
  const filteredReservations = useMemo(
    () =>
      reservations.filter(
        (r) =>
          (venue === "group" || r.venue === venue) &&
          `${r.guest} ${r.phone} ${r.source}`
            .toLowerCase()
            .includes(query.toLowerCase())
      ),
    [venue, query]
  );

  const act = useCallback((message: string) => {
    setToast(message);
    setTimeout(() => setToast(""), 2600);
  }, []);

  function pageTitle(page: string): string {
    const titles: Record<string, string> = {
      command: "Tonight Command",
      calendar: "Group Calendar",
      reservations: "Reservations",
      floor: "Floor & Tables",
      guests: "Guest Intelligence",
      staff: "Workforce Command",
      promoters: "Promoter Intelligence",
      approvals: "Approval Center",
      incidents: "Incident Command",
      social: "Social Command",
      reports: "Performance Reports",
      "white-label": "White Label Control",
    };
    return titles[page] || page;
  }

  return (
    <main className="app-shell" style={{ "--accent": current.accent } as React.CSSProperties}>
      <CommandSidebar
        venue={venue}
        onVenueChange={(v) => setVenue(v as VenueKey)}
        active={active}
        onNavChange={setActive}
      />

      <section className="workspace">
        <CommandHeader
          title={pageTitle(active)}
          subtitle={
            venue === "group"
              ? "OWNER GROUP COMMAND"
              : `${current.name.toUpperCase()} · VENUE COMMAND`
          }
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

        {active === "calendar" && <GroupCalendar currentVenue={venue} />}
        {active === "floor" && <FloorAndTables currentVenue={venue} />}
        {active === "staff" && <WorkforceCommand currentVenue={venue} />}
        {active === "reservations" && <ReservationsCommand currentVenue={venue} />}
        {active === "guests" && <GuestIntelligence currentVenue={venue} />}
        {active === "promoters" && <PromoterCommand currentVenue={venue} />}
        {active === "approvals" && <ApprovalCenter currentVenue={venue} />}
        {active === "incidents" && <IncidentCommand currentVenue={venue} />}
        {active === "social" && <SocialCommand currentVenue={venue} />}
        {active === "reports" && <PerformanceReports currentVenue={venue} />}
        {active === "white-label" && <WhiteLabelControl currentVenue={venue} />}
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
            <span className="eyebrow">NIGHTOPS COMMAND</span>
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
