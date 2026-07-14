"use client";
import { useParams, useRouter } from "next/navigation";
import { CommandSidebar } from "@/components/layout/CommandSidebar";
import { CommandHeader } from "@/components/layout/CommandHeader";
import type { VenueKey } from "@/lib/types";
export default function SettingsPage() {
  const params = useParams();
  const venueSlug = (params?.venueSlug as VenueKey) || "ora";
  const router = useRouter();
  return (
    <main className="app-shell" style={{ "--accent": "#d4a94d" } as React.CSSProperties}>
      <CommandSidebar venue={venueSlug} onVenueChange={(v) => router.push(`/v/${v}/staff/settings`)} active="staff" onNavChange={() => {}} />
      <section className="workspace">
        <CommandHeader title="Staff Settings" subtitle="CONFIGURATION & PREFERENCES" query="" onQueryChange={() => {}} onAlertsClick={() => {}} onQuickActionClick={() => {}} />
        <div className="page" style={{ padding: "40px", color: "#6b7280" }}>Settings coming soon...</div>
      </section>
    </main>
  );
}
