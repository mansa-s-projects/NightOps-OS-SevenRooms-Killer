"use client";

import { useParams, useRouter } from "next/navigation";
import { CommandSidebar } from "@/components/layout/CommandSidebar";
import { CommandHeader } from "@/components/layout/CommandHeader";
import type { VenueKey } from "@/lib/types";

export default function DepartmentsPage() {
  const params = useParams();
  const router = useRouter();
  const venueSlug = (params?.venueSlug as VenueKey) || "ora";

  return (
    <main className="app-shell" style={{ "--accent": "#d4a94d" } as React.CSSProperties}>
      <CommandSidebar venue={venueSlug} onVenueChange={(v) => router.push(`/v/${v}/staff/departments`)} active="staff" onNavChange={() => {}} />
      <section className="workspace">
        <CommandHeader title="Departments & Roles" subtitle="ORGANIZATIONAL STRUCTURE" query="" onQueryChange={() => {}} onAlertsClick={() => {}} onQuickActionClick={() => {}} />
        <div className="page" style={{ padding: "40px", color: "#6b7280" }}>
          <p>Departments & Roles management coming soon...</p>
        </div>
      </section>
    </main>
  );
}
