"use client";
import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { CommandSidebar } from "@/components/layout/CommandSidebar";
import { CommandHeader } from "@/components/layout/CommandHeader";

export default function Page() {
  const params = useParams();
  const router = useRouter();
  const venueSlug = (params?.venueSlug as string) || "ora";
  const [active, setActive] = useState("social");
  const [query, setQuery] = useState("");

  return (
    <main className="app-shell">
      <CommandSidebar venue={venueSlug} onVenueChange={(v) => router.push("/v/" + v + "/social")} active={active} onNavChange={(n) => setActive(n)} />
      <section className="workspace">
        <CommandHeader title="Social" subtitle="OPERATIONAL CONTROL" query={query} onQueryChange={setQuery} onAlertsClick={() => {}} onQuickActionClick={() => {}} />
        <div className="page" style={{ padding: "40px" }}>
          <h1>Social</h1>
          <p>Premium nightlife operations module</p>
        </div>
      </section>
    </main>
  );
}
