"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { useSupabaseClient } from "@/lib/hooks/useSupabaseClient";
import { CommandSidebar } from "@/components/layout/CommandSidebar";
import { CommandHeader } from "@/components/layout/CommandHeader";
import { PageWrapper } from "@/components/layout/PageWrapper";

type SettingsTab = "profile" | "branding" | "hours" | "payments" | "notifications" | "integrations";

interface VenueProfile {
  id: string;
  name: string;
  slug: string;
  description: string;
  phone: string;
  email: string;
  website: string;
  address: string;
  city: string;
  capacity: number;
  venue_type: string;
  established_year: number;
}

interface BrandingSettings {
  logo_url: string;
  primary_color: string;
  secondary_color: string;
  accent_color: string;
  font_family: string;
  cover_image_url: string;
  tagline: string;
  social_links: Record<string, string>;
}

interface OperatingHour {
  id: string;
  day_of_week: number;
  open_time: string;
  close_time: string;
  is_closed: boolean;
  label: string;
}

interface PaymentConfig {
  deposit_percentage: number;
  deposit_required: boolean;
  min_deposit_amount: number;
  cancellation_policy: string;
  cancellation_hours: number;
  accepted_payment_methods: string[];
  currency: string;
  tax_rate: number;
  service_charge_percentage: number;
}

interface Integration {
  id: string;
  name: string;
  type: string;
  status: "connected" | "disconnected" | "error";
  description: string;
  icon: string;
}

const dayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export default function SettingsPage() {
  const params = useParams();
  const router = useRouter();
  const supabase = useSupabaseClient();
  const venueSlug = (params?.venueSlug as string) || "ora";

  const [activeTab, setActiveTab] = useState<SettingsTab>("profile");
  const [query, setQuery] = useState("");
  const [venueId, setVenueId] = useState("");
  const [organizationId, setOrganizationId] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState("");
  const [saving, setSaving] = useState(false);

  const act = useCallback((message: string) => {
    setToast(message);
    setTimeout(() => setToast(""), 2600);
  }, []);

  // Form states
  const [profile, setProfile] = useState<VenueProfile>({
    id: "", name: "", slug: "", description: "", phone: "", email: "",
    website: "", address: "", city: "", capacity: 0, venue_type: "nightclub", established_year: 2024,
  });
  const [branding, setBranding] = useState<BrandingSettings>({
    logo_url: "", primary_color: "#d8aa55", secondary_color: "#1a1a2e",
    accent_color: "#e8bb66", font_family: "Inter", cover_image_url: "",
    tagline: "", social_links: {},
  });
  const [hours, setHours] = useState<OperatingHour[]>(
    dayNames.map((name, i) => ({
      id: `day-${i}`,
      day_of_week: i,
      open_time: "18:00",
      close_time: "02:00",
      is_closed: i === 0 || i === 1,
      label: name,
    }))
  );
  const [paymentConfig, setPaymentConfig] = useState<PaymentConfig>({
    deposit_percentage: 20,
    deposit_required: true,
    min_deposit_amount: 500,
    cancellation_policy: "flexible",
    cancellation_hours: 24,
    accepted_payment_methods: ["cash", "card", "crypto"],
    currency: "AED",
    tax_rate: 5,
    service_charge_percentage: 10,
  });
  const [integrations, setIntegrations] = useState<Integration[]>([
    { id: "1", name: "Supabase", type: "database", status: "connected", description: "Primary database and authentication", icon: "🔷" },
    { id: "2", name: "OpenRouter", type: "ai", status: "connected", description: "AI model routing and inference", icon: "🤖" },
    { id: "3", name: "Instagram", type: "social", status: "connected", description: "Social media integration and analytics", icon: "📸" },
    { id: "4", name: "Payment Gateway", type: "payment", status: "disconnected", description: "Process deposits and payments", icon: "💳" },
    { id: "5", name: "Email Service", type: "communication", status: "connected", description: "Transactional emails and notifications", icon: "📧" },
    { id: "6", name: "SMS Gateway", type: "communication", status: "disconnected", description: "SMS alerts and promotions", icon: "📱" },
    { id: "7", name: "Calendar Sync", type: "calendar", status: "disconnected", description: "Two-way calendar synchronization", icon: "📅" },
    { id: "8", name: "CRM Platform", type: "crm", status: "disconnected", description: "Customer relationship management", icon: "👥" },
  ]);
  const [acceptNewPayment, setAcceptNewPayment] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const { data: venues } = await (supabase as any)
          .from("venues")
          .select("id, organization_id")
          .eq("slug", venueSlug)
          .single();
        if (venues) {
          setVenueId((venues as any).id);
          setOrganizationId((venues as any).organization_id);
        }
      } catch (err) {
        setError("Failed to load venue");
      }
    })();
  }, [venueSlug]);

  const loadSettings = useCallback(async () => {
    if (!venueId || !organizationId) return;
    try {
      setLoading(true);
      // Load venue profile
      const { data: venueData } = await (supabase as any)
        .from("venues")
        .select("*")
        .eq("id", venueId)
        .single();
      if (venueData) {
        setProfile({
          id: venueData.id,
          name: venueData.name || "",
          slug: venueData.slug || "",
          description: venueData.description || "",
          phone: venueData.phone || "",
          email: venueData.email || "",
          website: venueData.website || "",
          address: venueData.address || "",
          city: venueData.city || "",
          capacity: venueData.capacity || 0,
          venue_type: venueData.venue_type || "nightclub",
          established_year: venueData.established_year || 2024,
        });
        if (venueData.branding) {
          setBranding((prev) => ({ ...prev, ...venueData.branding }));
        }
      }

      // Load operating hours
      const { data: hoursData } = await (supabase as any)
        .from("venue_hours")
        .select("*")
        .eq("venue_id", venueId)
        .order("day_of_week", { ascending: true });
      if (hoursData && hoursData.length > 0) {
        setHours(hoursData.map((h: any) => ({
          id: h.id,
          day_of_week: h.day_of_week,
          open_time: h.open_time?.slice(0, 5) || "18:00",
          close_time: h.close_time?.slice(0, 5) || "02:00",
          is_closed: h.is_closed || false,
          label: dayNames[h.day_of_week] || `Day ${h.day_of_week}`,
        })));
      }

      // Load payment config
      const { data: paymentData } = await (supabase as any)
        .from("venue_payment_config")
        .select("*")
        .eq("venue_id", venueId)
        .single();
      if (paymentData) {
        setPaymentConfig({
          deposit_percentage: paymentData.deposit_percentage ?? 20,
          deposit_required: paymentData.deposit_required ?? true,
          min_deposit_amount: paymentData.min_deposit_amount ?? 500,
          cancellation_policy: paymentData.cancellation_policy || "flexible",
          cancellation_hours: paymentData.cancellation_hours ?? 24,
          accepted_payment_methods: paymentData.accepted_payment_methods || ["cash", "card"],
          currency: paymentData.currency || "AED",
          tax_rate: paymentData.tax_rate ?? 5,
          service_charge_percentage: paymentData.service_charge_percentage ?? 10,
        });
      }
    } catch (err) {
      setError("Failed to load settings");
    } finally {
      setLoading(false);
    }
  }, [supabase, venueId, organizationId]);

  useEffect(() => {
    if (venueId && organizationId) {
      loadSettings();
    }
  }, [venueId, organizationId, loadSettings]);

  const saveProfile = useCallback(async () => {
    setSaving(true);
    try {
      await (supabase as any)
        .from("venues")
        .update({
          name: profile.name,
          description: profile.description,
          phone: profile.phone,
          email: profile.email,
          website: profile.website,
          address: profile.address,
          city: profile.city,
          capacity: profile.capacity,
          venue_type: profile.venue_type,
          established_year: profile.established_year,
        })
        .eq("id", venueId);
      act("Profile saved successfully");
    } catch (err) {
      setError("Failed to save profile");
    } finally {
      setSaving(false);
    }
  }, [supabase, venueId, profile, act]);

  const saveBranding = useCallback(async () => {
    setSaving(true);
    try {
      await (supabase as any)
        .from("venues")
        .update({ branding })
        .eq("id", venueId);
      act("Branding saved successfully");
    } catch {
      setError("Failed to save branding");
    } finally {
      setSaving(false);
    }
  }, [supabase, venueId, branding, act]);

  const saveHours = useCallback(async () => {
    setSaving(true);
    try {
      for (const h of hours) {
        await (supabase as any)
          .from("venue_hours")
          .upsert({
            venue_id: venueId,
            day_of_week: h.day_of_week,
            open_time: h.open_time,
            close_time: h.close_time,
            is_closed: h.is_closed,
          }, { onConflict: "venue_id, day_of_week" });
      }
      act("Operating hours saved");
    } catch {
      setError("Failed to save hours");
    } finally {
      setSaving(false);
    }
  }, [supabase, venueId, hours, act]);

  const savePayments = useCallback(async () => {
    setSaving(true);
    try {
      await (supabase as any)
        .from("venue_payment_config")
        .upsert({
          venue_id: venueId,
          ...paymentConfig,
        }, { onConflict: "venue_id" });
      act("Payment config saved");
    } catch {
      setError("Failed to save payment config");
    } finally {
      setSaving(false);
    }
  }, [supabase, venueId, paymentConfig, act]);

  const toggleIntegration = useCallback(
    async (id: string) => {
      setIntegrations((prev) =>
        prev.map((i) =>
          i.id === id
            ? { ...i, status: i.status === "disconnected" ? "connected" : "disconnected" }
            : i
        )
      );
      const integration = integrations.find((i) => i.id === id);
      if (integration) {
        act(`${integration.status === "disconnected" ? "Connected" : "Disconnected"} ${integration.name}`);
      }
    },
    [integrations, act]
  );

  const addPaymentMethod = useCallback(() => {
    if (acceptNewPayment && !paymentConfig.accepted_payment_methods.includes(acceptNewPayment)) {
      setPaymentConfig((prev) => ({
        ...prev,
        accepted_payment_methods: [...prev.accepted_payment_methods, acceptNewPayment],
      }));
      setAcceptNewPayment("");
    }
  }, [acceptNewPayment, paymentConfig]);

  const removePaymentMethod = useCallback((method: string) => {
    setPaymentConfig((prev) => ({
      ...prev,
      accepted_payment_methods: prev.accepted_payment_methods.filter((m) => m !== method),
    }));
  }, []);

  const tabs: { key: SettingsTab; label: string; icon: string }[] = [
    { key: "profile", label: "Venue Profile", icon: "🏛️" },
    { key: "branding", label: "Branding", icon: "🎨" },
    { key: "hours", label: "Operating Hours", icon: "🕐" },
    { key: "payments", label: "Payment Config", icon: "💳" },
    { key: "notifications", label: "Notification Prefs", icon: "🔔" },
    { key: "integrations", label: "Integrations", icon: "🔗" },
  ];

  const inputClass = "w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm focus:border-[#d8aa55] focus:outline-none";
  const labelClass = "block text-xs font-medium text-gray-400 mb-1";
  const selectClass = "w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm focus:border-[#d8aa55] focus:outline-none";

  if (loading) {
    return (
      <main className="app-shell" style={{ "--accent": "#d8aa55" } as React.CSSProperties}>
        <CommandSidebar venue={venueSlug} collapsed={false} mobileOpen={false} onToggleCollapse={() => {}} onMobileClose={() => {}} />
        <section className="workspace">
          <CommandHeader title="Settings" subtitle="VENUE CONFIGURATION" query={query} onQueryChange={setQuery} onAlertsClick={() => {}} onQuickActionClick={() => {}} />
          <PageWrapper style={{ padding: "40px" }}>
            <div className="text-center py-12 text-gray-400">Loading settings...</div>
          </PageWrapper>
        </section>
      </main>
    );
  }

  return (
    <main className="app-shell" style={{ "--accent": "#d8aa55" } as React.CSSProperties}>
      <CommandSidebar
              venue={venueSlug}
              collapsed={false}
              mobileOpen={false}
              onToggleCollapse={() => {}}
              onMobileClose={() => {}}
            />
      <section className="workspace">
        <CommandHeader
          title="Settings"
          subtitle="VENUE CONFIGURATION"
          query={query}
          onQueryChange={setQuery}
          onAlertsClick={() => {}}
          onQuickActionClick={() => {}}
        />

        <PageWrapper style={{ padding: "40px", display: "flex", flexDirection: "column", gap: "24px" }}>
          {error && (
            <div className="p-4 bg-red-500/20 border border-red-500/50 rounded text-red-300 text-sm">
              {error}
              <button onClick={() => setError("")} className="ml-4 underline">Dismiss</button>
            </div>
          )}

          {/* Tab bar */}
          <div className="flex gap-1 border-b border-[#333] pb-2 overflow-x-auto">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`px-4 py-2 rounded-t text-sm font-medium whitespace-nowrap transition-colors ${
                  activeTab === tab.key
                    ? "bg-[#d8aa55] text-black"
                    : "bg-transparent text-gray-400 hover:text-white hover:bg-[#222]"
                }`}
              >
                <span className="mr-2">{tab.icon}</span>
                {tab.label}
              </button>
            ))}
          </div>

          {/* Venue Profile */}
          {activeTab === "profile" && (
            <div className="bg-[#1a1a1a] border border-[#333] rounded-lg p-6">
              <h2 className="text-lg font-semibold text-white mb-6">Venue Profile</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>Venue Name</label>
                  <input type="text" value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>Slug</label>
                  <input type="text" value={profile.slug} disabled className={`${inputClass} opacity-50 cursor-not-allowed`} />
                </div>
                <div className="md:col-span-2">
                  <label className={labelClass}>Description</label>
                  <textarea value={profile.description} onChange={(e) => setProfile({ ...profile, description: e.target.value })} className={inputClass} rows={3} />
                </div>
                <div>
                  <label className={labelClass}>Phone</label>
                  <input type="text" value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>Email</label>
                  <input type="email" value={profile.email} onChange={(e) => setProfile({ ...profile, email: e.target.value })} className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>Website</label>
                  <input type="url" value={profile.website} onChange={(e) => setProfile({ ...profile, website: e.target.value })} className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>Venue Type</label>
                  <select value={profile.venue_type} onChange={(e) => setProfile({ ...profile, venue_type: e.target.value })} className={selectClass}>
                    <option value="nightclub">Nightclub</option>
                    <option value="lounge">Lounge</option>
                    <option value="bar">Bar</option>
                    <option value="restaurant">Restaurant</option>
                    <option value="concert_hall">Concert Hall</option>
                    <option value="beach_club">Beach Club</option>
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Capacity</label>
                  <input type="number" value={profile.capacity} onChange={(e) => setProfile({ ...profile, capacity: parseInt(e.target.value) || 0 })} className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>Address</label>
                  <input type="text" value={profile.address} onChange={(e) => setProfile({ ...profile, address: e.target.value })} className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>City</label>
                  <input type="text" value={profile.city} onChange={(e) => setProfile({ ...profile, city: e.target.value })} className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>Established Year</label>
                  <input type="number" value={profile.established_year} onChange={(e) => setProfile({ ...profile, established_year: parseInt(e.target.value) || 2024 })} className={inputClass} />
                </div>
              </div>
              <div className="mt-6 flex justify-end">
                <button
                  onClick={saveProfile}
                  disabled={saving}
                  className="px-6 py-2 bg-[#d8aa55] text-black font-medium rounded text-sm hover:bg-[#e8bb66] disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Save Profile"}
                </button>
              </div>
            </div>
          )}

          {/* Branding */}
          {activeTab === "branding" && (
            <div className="bg-[#1a1a1a] border border-[#333] rounded-lg p-6">
              <h2 className="text-lg font-semibold text-white mb-6">Branding Settings</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>Primary Color</label>
                  <div className="flex gap-2">
                    <input
                      type="color"
                      value={branding.primary_color}
                      onChange={(e) => setBranding({ ...branding, primary_color: e.target.value })}
                      className="w-10 h-10 rounded cursor-pointer bg-transparent border-0"
                    />
                    <input
                      type="text"
                      value={branding.primary_color}
                      onChange={(e) => setBranding({ ...branding, primary_color: e.target.value })}
                      className={inputClass}
                    />
                  </div>
                </div>
                <div>
                  <label className={labelClass}>Secondary Color</label>
                  <div className="flex gap-2">
                    <input
                      type="color"
                      value={branding.secondary_color}
                      onChange={(e) => setBranding({ ...branding, secondary_color: e.target.value })}
                      className="w-10 h-10 rounded cursor-pointer bg-transparent border-0"
                    />
                    <input
                      type="text"
                      value={branding.secondary_color}
                      onChange={(e) => setBranding({ ...branding, secondary_color: e.target.value })}
                      className={inputClass}
                    />
                  </div>
                </div>
                <div>
                  <label className={labelClass}>Accent Color</label>
                  <div className="flex gap-2">
                    <input
                      type="color"
                      value={branding.accent_color}
                      onChange={(e) => setBranding({ ...branding, accent_color: e.target.value })}
                      className="w-10 h-10 rounded cursor-pointer bg-transparent border-0"
                    />
                    <input
                      type="text"
                      value={branding.accent_color}
                      onChange={(e) => setBranding({ ...branding, accent_color: e.target.value })}
                      className={inputClass}
                    />
                  </div>
                </div>
                <div>
                  <label className={labelClass}>Font Family</label>
                  <select value={branding.font_family} onChange={(e) => setBranding({ ...branding, font_family: e.target.value })} className={selectClass}>
                    <option value="Inter">Inter</option>
                    <option value="SF Pro">SF Pro</option>
                    <option value="Roboto">Roboto</option>
                    <option value="Playfair Display">Playfair Display</option>
                    <option value="Space Grotesk">Space Grotesk</option>
                  </select>
                </div>
                <div className="md:col-span-2">
                  <label className={labelClass}>Tagline</label>
                  <input
                    type="text"
                    value={branding.tagline}
                    onChange={(e) => setBranding({ ...branding, tagline: e.target.value })}
                    className={inputClass}
                    placeholder="e.g., The Ultimate Nightlife Experience"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className={labelClass}>Logo URL</label>
                  <input type="url" value={branding.logo_url} onChange={(e) => setBranding({ ...branding, logo_url: e.target.value })} className={inputClass} placeholder="https://..." />
                </div>
                <div className="md:col-span-2">
                  <label className={labelClass}>Cover Image URL</label>
                  <input type="url" value={branding.cover_image_url} onChange={(e) => setBranding({ ...branding, cover_image_url: e.target.value })} className={inputClass} placeholder="https://..." />
                </div>
              </div>
              {/* Preview */}
              <div className="mt-6 p-4 rounded-lg" style={{ backgroundColor: branding.secondary_color }}>
                <p className="text-xs text-gray-400 uppercase tracking-wider mb-2">Preview</p>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg flex items-center justify-center font-bold text-sm" style={{ backgroundColor: branding.primary_color, color: "#000" }}>
                    {profile.name?.charAt(0) || "V"}
                  </div>
                  <div>
                    <p className="font-semibold" style={{ color: branding.primary_color, fontFamily: branding.font_family }}>{profile.name || "Venue Name"}</p>
                    <p className="text-xs" style={{ color: branding.accent_color }}>{branding.tagline || "Tagline"}</p>
                  </div>
                </div>
              </div>
              <div className="mt-6 flex justify-end">
                <button onClick={saveBranding} disabled={saving} className="px-6 py-2 bg-[#d8aa55] text-black font-medium rounded text-sm hover:bg-[#e8bb66] disabled:opacity-50">
                  {saving ? "Saving..." : "Save Branding"}
                </button>
              </div>
            </div>
          )}

          {/* Operating Hours */}
          {activeTab === "hours" && (
            <div className="bg-[#1a1a1a] border border-[#333] rounded-lg p-6">
              <h2 className="text-lg font-semibold text-white mb-6">Operating Hours</h2>
              <div className="space-y-3">
                {hours.map((h) => (
                  <div key={h.day_of_week} className="flex items-center gap-4 p-3 rounded bg-[#222]">
                    <div className="w-24">
                      <span className="text-sm font-medium text-white">{h.label}</span>
                    </div>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={h.is_closed}
                        onChange={() => setHours((prev) =>
                          prev.map((d) =>
                            d.day_of_week === h.day_of_week ? { ...d, is_closed: !d.is_closed } : d
                          )
                        )}
                        className="accent-[#d8aa55]"
                      />
                      <span className="text-xs text-gray-400">Closed</span>
                    </label>
                    {!h.is_closed && (
                      <>
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-gray-500">Open</span>
                          <input
                            type="time"
                            value={h.open_time}
                            onChange={(e) =>
                              setHours((prev) =>
                                prev.map((d) =>
                                  d.day_of_week === h.day_of_week ? { ...d, open_time: e.target.value } : d
                                )
                              )
                            }
                            className="px-2 py-1 bg-[#1a1a1a] border border-[#444] rounded text-white text-sm w-28"
                          />
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-gray-500">Close</span>
                          <input
                            type="time"
                            value={h.close_time}
                            onChange={(e) =>
                              setHours((prev) =>
                                prev.map((d) =>
                                  d.day_of_week === h.day_of_week ? { ...d, close_time: e.target.value } : d
                                )
                              )
                            }
                            className="px-2 py-1 bg-[#1a1a1a] border border-[#444] rounded text-white text-sm w-28"
                          />
                        </div>
                      </>
                    )}
                  </div>
                ))}
              </div>
              <div className="mt-6 flex justify-end">
                <button onClick={saveHours} disabled={saving} className="px-6 py-2 bg-[#d8aa55] text-black font-medium rounded text-sm hover:bg-[#e8bb66] disabled:opacity-50">
                  {saving ? "Saving..." : "Save Hours"}
                </button>
              </div>
            </div>
          )}

          {/* Payment Config */}
          {activeTab === "payments" && (
            <div className="bg-[#1a1a1a] border border-[#333] rounded-lg p-6">
              <h2 className="text-lg font-semibold text-white mb-6">Payment Configuration</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>Deposit Required</label>
                  <label className="flex items-center gap-2 cursor-pointer mt-1">
                    <input
                      type="checkbox"
                      checked={paymentConfig.deposit_required}
                      onChange={(e) => setPaymentConfig({ ...paymentConfig, deposit_required: e.target.checked })}
                      className="accent-[#d8aa55]"
                    />
                    <span className="text-sm text-gray-300">Require deposit for reservations</span>
                  </label>
                </div>
                <div>
                  <label className={labelClass}>Currency</label>
                  <select value={paymentConfig.currency} onChange={(e) => setPaymentConfig({ ...paymentConfig, currency: e.target.value })} className={selectClass}>
                    <option value="AED">AED - UAE Dirham</option>
                    <option value="USD">USD - US Dollar</option>
                    <option value="EUR">EUR - Euro</option>
                    <option value="GBP">GBP - British Pound</option>
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Deposit Percentage (%)</label>
                  <input
                    type="number"
                    value={paymentConfig.deposit_percentage}
                    onChange={(e) => setPaymentConfig({ ...paymentConfig, deposit_percentage: parseInt(e.target.value) || 0 })}
                    className={inputClass}
                    min={0}
                    max={100}
                  />
                </div>
                <div>
                  <label className={labelClass}>Min Deposit Amount ({paymentConfig.currency})</label>
                  <input
                    type="number"
                    value={paymentConfig.min_deposit_amount}
                    onChange={(e) => setPaymentConfig({ ...paymentConfig, min_deposit_amount: parseInt(e.target.value) || 0 })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Cancellation Policy</label>
                  <select value={paymentConfig.cancellation_policy} onChange={(e) => setPaymentConfig({ ...paymentConfig, cancellation_policy: e.target.value })} className={selectClass}>
                    <option value="flexible">Flexible (24h free)</option>
                    <option value="moderate">Moderate (48h free)</option>
                    <option value="strict">Strict (72h free)</option>
                    <option value="non_refundable">Non-Refundable</option>
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Cancellation Window (hours)</label>
                  <input
                    type="number"
                    value={paymentConfig.cancellation_hours}
                    onChange={(e) => setPaymentConfig({ ...paymentConfig, cancellation_hours: parseInt(e.target.value) || 0 })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Tax Rate (%)</label>
                  <input
                    type="number"
                    value={paymentConfig.tax_rate}
                    onChange={(e) => setPaymentConfig({ ...paymentConfig, tax_rate: parseInt(e.target.value) || 0 })}
                    className={inputClass}
                    min={0}
                    max={100}
                  />
                </div>
                <div>
                  <label className={labelClass}>Service Charge (%)</label>
                  <input
                    type="number"
                    value={paymentConfig.service_charge_percentage}
                    onChange={(e) => setPaymentConfig({ ...paymentConfig, service_charge_percentage: parseInt(e.target.value) || 0 })}
                    className={inputClass}
                    min={0}
                    max={100}
                  />
                </div>
                <div className="md:col-span-2">
                  <label className={labelClass}>Accepted Payment Methods</label>
                  <div className="flex flex-wrap gap-2 mt-1">
                    {paymentConfig.accepted_payment_methods.map((method) => (
                      <span key={method} className="px-3 py-1 rounded-full bg-[#d8aa55]/20 text-[#d8aa55] text-xs font-medium flex items-center gap-1">
                        {method}
                        <button onClick={() => removePaymentMethod(method)} className="ml-1 hover:text-white">×</button>
                      </span>
                    ))}
                    <div className="flex gap-1">
                      <input
                        type="text"
                        value={acceptNewPayment}
                        onChange={(e) => setAcceptNewPayment(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addPaymentMethod())}
                        className="px-2 py-1 bg-[#222] border border-[#444] rounded text-white text-xs w-24"
                        placeholder="Add method"
                      />
                      <button onClick={addPaymentMethod} className="px-2 py-1 bg-[#d8aa55] text-black text-xs rounded hover:bg-[#e8bb66]">+</button>
                    </div>
                  </div>
                </div>
              </div>
              <div className="mt-6 flex justify-end">
                <button onClick={savePayments} disabled={saving} className="px-6 py-2 bg-[#d8aa55] text-black font-medium rounded text-sm hover:bg-[#e8bb66] disabled:opacity-50">
                  {saving ? "Saving..." : "Save Payment Config"}
                </button>
              </div>
            </div>
          )}

          {/* Notification Preferences (inline settings) */}
          {activeTab === "notifications" && (
            <div className="bg-[#1a1a1a] border border-[#333] rounded-lg p-6">
              <h2 className="text-lg font-semibold text-white mb-6">Notification Preferences</h2>
              <p className="text-sm text-gray-400 mb-4">Configure which notifications your venue sends to staff and management.</p>
              <div className="space-y-3">
                {[
                  { key: "venue_alerts", label: "Venue Alerts", desc: "Real-time operational alerts and system notifications" },
                  { key: "approval_requests", label: "Approval Requests", desc: "Pending approvals for bookings, promotions, and changes" },
                  { key: "staff_updates", label: "Staff Updates", desc: "Schedule changes, time-off, and staffing alerts" },
                  { key: "revenue_milestones", label: "Revenue Milestones", desc: "Revenue targets, thresholds, and anomalies" },
                  { key: "vip_arrivals", label: "VIP Arrivals", desc: "Notify staff when VIP guests arrive or are expected" },
                  { key: "incident_alerts", label: "Incident Alerts", desc: "Safety incidents, security alerts, and compliance issues" },
                  { key: "guest_feedback", label: "Guest Feedback", desc: "Reviews, ratings, and guest satisfaction data" },
                  { key: "promotion_results", label: "Promotion Results", desc: "Campaign performance and marketing analytics" },
                ].map((item) => (
                  <div key={item.key} className="flex items-center justify-between p-3 rounded bg-[#222]">
                    <div>
                      <p className="text-sm text-white font-medium">{item.label}</p>
                      <p className="text-xs text-gray-500 mt-0.5">{item.desc}</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input type="checkbox" defaultChecked className="sr-only peer" />
                      <div className="w-9 h-5 bg-[#444] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#d8aa55]" />
                    </label>
                  </div>
                ))}
              </div>
              <div className="mt-6 p-4 rounded bg-[#222]">
                <p className="text-xs text-gray-400">
                  ⚙ Full notification preferences with email, push, SMS, and in-app toggles are available in the Notification Center.
                </p>
              </div>
            </div>
          )}

          {/* Integrations */}
          {activeTab === "integrations" && (
            <div className="bg-[#1a1a1a] border border-[#333] rounded-lg p-6">
              <h2 className="text-lg font-semibold text-white mb-2">Integrations</h2>
              <p className="text-sm text-gray-400 mb-6">Connect your venue with third-party services and platforms.</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {integrations.map((integration) => (
                  <div
                    key={integration.id}
                    className={`p-4 rounded-lg border transition-colors ${
                      integration.status === "connected"
                        ? "bg-[#1a1a1a] border-[#57c98a]/40"
                        : integration.status === "error"
                        ? "bg-[#1a1a1a] border-[#ef4444]/40"
                        : "bg-[#1a1a1a] border-[#333]"
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <span className="text-2xl">{integration.icon}</span>
                        <div>
                          <h3 className="text-white font-medium text-sm">{integration.name}</h3>
                          <p className="text-xs text-gray-500 mt-0.5">{integration.description}</p>
                        </div>
                      </div>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                        integration.status === "connected"
                          ? "bg-[#57c98a]/20 text-[#57c98a]"
                          : integration.status === "error"
                          ? "bg-[#ef4444]/20 text-[#ef4444]"
                          : "bg-[#6b7280]/20 text-[#6b7280]"
                      }`}>
                        {integration.status}
                      </span>
                    </div>
                    <div className="mt-3 pt-3 border-t border-[#222] flex justify-end">
                      <button
                        onClick={() => toggleIntegration(integration.id)}
                        className={`px-3 py-1.5 rounded text-xs font-medium ${
                          integration.status === "connected"
                            ? "bg-[#ef4444]/20 text-[#ef4444] hover:bg-[#ef4444]/30"
                            : "bg-[#d8aa55] text-black hover:bg-[#e8bb66]"
                        }`}
                      >
                        {integration.status === "connected" ? "Disconnect" : "Connect"}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </PageWrapper>
      </section>

      {toast && (
        <div className="toast fixed bottom-4 right-4 rounded border border-[#d8aa55] bg-[#111] px-4 py-3 font-medium text-[#d8aa55] shadow-lg">
          ✓ {toast}
        </div>
      )}
    </main>
  );
}