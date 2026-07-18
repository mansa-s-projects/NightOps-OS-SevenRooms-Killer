"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import { useSupabaseClient } from "@/lib/hooks/useSupabaseClient";
import { CommandHeader } from "@/components/layout/CommandHeader";
import { PageSkeleton, PageError, PageEmpty } from "@/components/layout/PageStates";

export default function SettingsPage() {
  const params = useParams();
  const supabase = useSupabaseClient();
  const venueSlug = (params?.venueSlug as string) || "ora";
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(() => { if (!cancelled) { setLoading(false); setError("Request timed out"); } }, 10000);
    (async () => {
      try {
        const { data: venue } = await (supabase as any).from("venues").select("id, settings").eq("slug", venueSlug).single();
        if (!cancelled && !venue) {
          setError("Venue not found");
        }
      } catch (e) {
        if (!cancelled) setError("Failed to load venue settings");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; clearTimeout(timer); };
  }, [venueSlug, supabase]);

  return (
    <section className="workspace">
      <CommandHeader title="Staff Settings" subtitle="STAFF · CONFIGURATION" />
      <div style={{ padding: "40px", display: "flex", flexDirection: "column", gap: "24px" }}>
        {loading ? <PageSkeleton lines={6} /> : error ? <PageError message={error} onRetry={() => window.location.reload()} /> : (
          <div className="space-y-6">
            <div className="bg-[#1a1a1a] border border-[#333] rounded-lg p-6">
              <h3 className="text-white font-semibold text-sm mb-4">Staff Configuration</h3>
              <div className="space-y-4">
                <div className="flex items-center justify-between py-2 border-b border-[#333]">
                  <div>
                    <p className="text-zinc-300 text-sm">Default Shift Duration</p>
                    <p className="text-zinc-600 text-xs">Configure standard shift length for scheduling</p>
                  </div>
                  <span className="text-zinc-500 text-sm">8 hours</span>
                </div>
                <div className="flex items-center justify-between py-2 border-b border-[#333]">
                  <div>
                    <p className="text-zinc-300 text-sm">Overtime Threshold</p>
                    <p className="text-zinc-600 text-xs">Hours beyond which overtime is calculated</p>
                  </div>
                  <span className="text-zinc-500 text-sm">40 hrs/week</span>
                </div>
                <div className="flex items-center justify-between py-2 border-b border-[#333]">
                  <div>
                    <p className="text-zinc-300 text-sm">Auto-approve Time Off</p>
                    <p className="text-zinc-600 text-xs">Automatically approve requests under threshold</p>
                  </div>
                  <span className="text-zinc-500 text-sm">Disabled</span>
                </div>
                <div className="flex items-center justify-between py-2">
                  <div>
                    <p className="text-zinc-300 text-sm">Break Policy</p>
                    <p className="text-zinc-600 text-xs">Paid/unpaid break rules for shifts</p>
                  </div>
                  <span className="text-zinc-500 text-sm">30 min unpaid</span>
                </div>
              </div>
            </div>
            <p className="text-xs text-zinc-600">Settings are managed per venue. Edit staff configuration policies here.</p>
          </div>
        )}
      </div>
    </section>
  );
}