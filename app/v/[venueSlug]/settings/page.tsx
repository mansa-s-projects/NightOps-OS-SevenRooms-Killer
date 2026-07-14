"use client";
import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { CommandSidebar } from "@/components/layout/CommandSidebar";
import { CommandHeader } from "@/components/layout/CommandHeader";

export default function Page() {
  const params = useParams();
  const router = useRouter();
  const venueSlug = (params?.venueSlug as string) || "ora";
  const [active, setActive] = useState("settings");
  const [query, setQuery] = useState("");

  return (
    <main className="app-shell">
      <CommandSidebar venue={venueSlug} onVenueChange={(v) => router.push("/v/" + v + "/settings")} active={active} onNavChange={(n) => setActive(n)} />
      <section className="workspace">
        <CommandHeader title="Settings" subtitle="OPERATIONAL CONTROL" query={query} onQueryChange={setQuery} onAlertsClick={() => {}} onQuickActionClick={() => {}} />
        <div className="page" style={{ padding: "40px" }}>
          <h1>Settings</h1>
          <p>Premium nightlife operations module</p>
        </div>
      </section>
    </main>
  );
}
