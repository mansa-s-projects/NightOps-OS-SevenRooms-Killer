"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import { useSupabaseClient } from "@/lib/hooks/useSupabaseClient";
import { CommandHeader } from "@/components/layout/CommandHeader";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { PageSkeleton, PageError, PageEmpty, IntegrationRequired } from "@/components/layout/PageStates";
import { getVenueBrand } from "@/lib/venue-branding";

export default function WhiteLabelPage() {
  const params = useParams();
  const supabase = useSupabaseClient();
  const venueSlug = (params?.venueSlug as string) || "ora";
  const brand = getVenueBrand(venueSlug);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [venue, setVenue] = useState<any>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        const { data } = await (supabase as any)
          .from("venues")
          .select("*")
          .eq("slug", venueSlug)
          .single();
        if (!cancelled) {
          setVenue(data || {});
        }
      } catch (err) {
        if (!cancelled) setError("Failed to load venue settings");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [venueSlug, supabase]);

  // Timeout safeguard
  useEffect(() => {
    const timer = setTimeout(() => {
      if (loading) {
        setLoading(false);
        setError("Request timed out");
      }
    }, 10000);
    return () => clearTimeout(timer);
  }, [loading]);

  if (loading) return <PageSkeleton lines={6} />;

  return (
    <section className="workspace">
      <CommandHeader
        title="White Label"
        subtitle="BRAND & VENUE IDENTITY"
      />
      <PageWrapper style={{ padding: "40px", display: "flex", flexDirection: "column", gap: "24px", maxWidth: "720px" }}>
        {error && (
          <div className="p-4 bg-amber-500/20 border border-amber-500/50 rounded text-amber-300 text-sm">{error}</div>
        )}

        <div className="bg-[#1a1a1a] border border-[#333] rounded-lg p-6 flex flex-col gap-6">
          <div>
            <h3 className="text-sm font-semibold text-white mb-3">Current Branding</h3>
            <div className="flex items-center gap-4 p-4 bg-[#222] rounded-lg">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={brand.logo} alt={brand.name} className="w-12 h-12 object-contain rounded-full" />
              <div>
                <p className="text-white font-bold text-sm">{brand.fullName}</p>
                <p className="text-[#5d6463] text-xs">{brand.subtitle}</p>
                <span className="inline-block w-3 h-3 rounded-full mt-1" style={{ backgroundColor: brand.accent }} />
              </div>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-3">Brand Settings</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-gray-400 mb-1">Venue Name</label>
                <input
                  type="text"
                  value={venue?.name || brand.fullName}
                  disabled
                  className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm opacity-60"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-400 mb-1">Accent Color</label>
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded border border-[#444]" style={{ backgroundColor: brand.accent }} />
                  <input
                    type="text"
                    value={brand.accent}
                    disabled
                    className="flex-1 px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm opacity-60"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="border-t border-[#333] pt-4">
            <p className="text-xs text-[#5d6463]">
              Full brand customization will be available in a future update. 
              Only platform owners can modify venue branding.
            </p>
          </div>
        </div>

        <div className="bg-[#1a1a1a] border border-[#333] rounded-lg p-6">
          <h3 className="text-sm font-semibold text-white mb-3">Login Page Branding</h3>
          <div className="flex items-center justify-center p-8 bg-[#0a0a0a] rounded-lg border border-[#333] min-h-[120px]">
            <div className="text-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={brand.logo} alt={brand.name} className="w-16 h-16 object-contain mx-auto mb-3 rounded-full" />
              <p className="text-white font-bold text-sm">{brand.name}</p>
              <p className="text-[#5d6463] text-xs mt-1">VENUE COMMAND</p>
            </div>
          </div>
        </div>
      </PageWrapper>
    </section>
  );
}