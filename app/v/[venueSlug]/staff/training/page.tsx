"use client";
import { useParams, useRouter } from "next/navigation";
import { CommandSidebar } from "@/components/layout/CommandSidebar";
import { CommandHeader } from "@/components/layout/CommandHeader";
import type { VenueKey } from "@/lib/types";
export default function TrainingPage() {
  const params = useParams();
  const venueSlug = (params?.venueSlug as VenueKey) || "ora";
  const router = useRouter();
  return (
    <main className="app-shell" style={{ "--accent": "#d4a94d" } as React.CSSProperties}>
      <CommandSidebar venue={venueSlug} onVenueChange={(v) => router.push(`/v/${v}/staff/training`)} active="staff" onNavChange={() => {}} />
      <section className="workspace">
        <CommandHeader title="Training" subtitle="STAFF DEVELOPMENT" query="" onQueryChange={() => {}} onAlertsClick={() => {}} onQuickActionClick={() => {}} />
        <div className="page" style={{ padding: "40px", color: "#6b7280" }}>Training management coming soon...</div>
      </section>
    </main>
  );
}
