"use client";

import { useState, useEffect } from "react";
import { createBrowserClient } from "@supabase/ssr";

export interface BookingService {
  id: string;
  name: string;
  description: string | null;
  duration_minutes: number;
  price: number;
  currency: string;
  capacity: number;
  category: string | null;
}

interface BookingServiceSelectorProps {
  calendarId: string;
  onSelect: (service: BookingService | null) => void;
  selected: BookingService | null;
}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export function BookingServiceSelector({
  calendarId,
  onSelect,
  selected,
}: BookingServiceSelectorProps) {
  const [services, setServices] = useState<BookingService[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const supabase = createBrowserClient(supabaseUrl, supabaseAnonKey);
        const { data, error: err } = await supabase
          .from("booking_services")
          .select("id, name, description, duration_minutes, price, currency, capacity, category")
          .eq("calendar_id", calendarId)
          .eq("status", "active")
          .eq("public_enabled", true)
          .order("name");

        if (cancelled) return;

        if (err) {
          setError(err.message);
        } else {
          setServices(data ?? []);
        }
      } catch (e) {
        if (!cancelled) setError("Failed to load services");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => { cancelled = true; };
  }, [calendarId]);

  if (loading) {
    return (
      <div className="space-y-3">
        <label className="block text-xs font-medium tracking-wide text-[#9eb0b5] uppercase">
          Select Service
        </label>
        <div className="animate-pulse space-y-2">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-16 rounded-xl bg-white/5 border border-white/10" />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-3">
        <label className="block text-xs font-medium tracking-wide text-[#9eb0b5] uppercase">
          Select Service
        </label>
        <div className="rounded-xl border border-red-800/40 bg-red-950/30 px-4 py-3 text-xs text-red-300">
          {error}
        </div>
      </div>
    );
  }

  if (services.length === 0) {
    return (
      <div className="space-y-3">
        <label className="block text-xs font-medium tracking-wide text-[#9eb0b5] uppercase">
          Select Service
        </label>
        <div className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-xs text-[#9eb0b5]">
          No services available for this calendar.
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <label className="block text-xs font-medium tracking-wide text-[#9eb0b5] uppercase">
        Select Service
      </label>
      <div className="grid gap-2">
        {services.map((service) => (
          <button
            key={service.id}
            type="button"
            onClick={() => onSelect(selected?.id === service.id ? null : service)}
            className={`flex items-center justify-between rounded-xl border px-4 py-3 text-left transition-all ${
              selected?.id === service.id
                ? "border-[#d8aa55] bg-[#d8aa55]/10"
                : "border-white/10 bg-white/[0.03] hover:border-white/25"
            }`}
          >
            <div className="flex-1 min-w-0">
              <span className="block text-sm font-medium text-[#f2f2ed] truncate">
                {service.name}
              </span>
              {service.description && (
                <span className="block text-xs text-[#9eb0b5] mt-0.5 line-clamp-2">
                  {service.description}
                </span>
              )}
              {service.category && (
                <span className="mt-1 inline-block rounded-full border border-white/10 px-2 py-0.5 text-[10px] text-[#788080]">
                  {service.category}
                </span>
              )}
            </div>
            <div className="ml-3 text-right flex-shrink-0">
              <span className="block text-sm font-semibold text-[#f2f2ed]">
                {service.price > 0
                  ? `${service.currency === "AED" ? "AED " : ""}${service.price.toLocaleString()}`
                  : "Free"}
              </span>
              <span className="block text-[10px] text-[#788080]">
                {service.duration_minutes} min
              </span>
              {service.capacity > 1 && (
                <span className="block text-[10px] text-[#788080]">
                  Up to {service.capacity} guests
                </span>
              )}
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}