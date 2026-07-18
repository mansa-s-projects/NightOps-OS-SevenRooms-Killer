"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { useSupabaseClient } from "@/lib/hooks/useSupabaseClient";
import { CommandSidebar } from "@/components/layout/CommandSidebar";
import { CommandHeader } from "@/components/layout/CommandHeader";
import { PageWrapper } from "@/components/layout/PageWrapper";

type NotificationTab = "all" | "alerts" | "approvals" | "system";

interface Notification {
  id: string;
  type: "alert" | "approval" | "system" | "mention" | "reminder";
  title: string;
  message: string;
  read: boolean;
  priority: "low" | "normal" | "high" | "critical";
  category: string;
  created_at: string;
  action_url?: string;
  actor_name?: string;
  venue_id?: string;
}

interface NotificationPreference {
  id: string;
  type: string;
  email: boolean;
  push: boolean;
  sms: boolean;
  in_app: boolean;
  label: string;
  description: string;
}

const priorityColors: Record<string, string> = {
  low: "#6b7280",
  normal: "#3b82f6",
  high: "#f59e0b",
  critical: "#ef4444",
};

const typeIcons: Record<string, string> = {
  alert: "⚠️",
  approval: "📋",
  system: "⚙️",
  mention: "💬",
  reminder: "⏰",
};

export default function NotificationsPage() {
  const params = useParams();
  const router = useRouter();
  const supabase = useSupabaseClient();
  const venueSlug = (params?.venueSlug as string) || "ora";

  const [activeTab, setActiveTab] = useState<NotificationTab>("all");
  const [query, setQuery] = useState("");
  const [venueId, setVenueId] = useState("");
  const [organizationId, setOrganizationId] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [preferences, setPreferences] = useState<NotificationPreference[]>([]);
  const [showPreferences, setShowPreferences] = useState(false);
  const [toast, setToast] = useState("");

  const act = useCallback((message: string) => {
    setToast(message);
    setTimeout(() => setToast(""), 2600);
  }, []);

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

  const loadNotifications = useCallback(async () => {
    if (!organizationId) return;
    try {
      setLoading(true);
      const { data } = await (supabase as any)
        .from("notifications")
        .select("*")
        .eq("organization_id", organizationId)
        .order("created_at", { ascending: false })
        .limit(100);
      setNotifications(data || []);
    } catch (err) {
      setError("Failed to load notifications");
    } finally {
      setLoading(false);
    }
  }, [supabase, organizationId]);

  const loadPreferences = useCallback(async () => {
    if (!organizationId) return;
    try {
      const { data: user } = await (supabase as any).auth.getUser();
      const userId = user?.user?.id;
      if (!userId) return;
      const { data } = await (supabase as any)
        .from("notification_preferences")
        .select("*")
        .eq("user_id", userId)
        .eq("organization_id", organizationId);
      if (data && data.length > 0) {
        setPreferences(data);
      } else {
        // Default preferences
        const defaults: NotificationPreference[] = [
          { id: "1", type: "venue_alerts", email: true, push: true, sms: false, in_app: true, label: "Venue Alerts", description: "Real-time operational alerts for your venue" },
          { id: "2", type: "approval_requests", email: true, push: true, sms: false, in_app: true, label: "Approval Requests", description: "Pending approvals requiring your attention" },
          { id: "3", type: "staff_updates", email: false, push: true, sms: false, in_app: true, label: "Staff Updates", description: "Schedule changes, time-off requests, and staffing alerts" },
          { id: "4", type: "revenue_alerts", email: true, push: false, sms: true, in_app: true, label: "Revenue Alerts", description: "Revenue milestones and anomalies" },
          { id: "5", type: "system_updates", email: false, push: false, sms: false, in_app: true, label: "System Updates", description: "Platform maintenance and feature updates" },
          { id: "6", type: "guest_activity", email: false, push: true, sms: false, in_app: true, label: "Guest Activity", description: "VIP arrivals, guest list changes, and notable guest activity" },
          { id: "7", type: "incident_reports", email: true, push: true, sms: true, in_app: true, label: "Incident Reports", description: "Safety incidents and compliance notifications" },
          { id: "8", type: "promotions", email: true, push: false, sms: false, in_app: true, label: "Promotions & Marketing", description: "Campaign results and promotional alerts" },
        ];
        setPreferences(defaults);
      }
    } catch {
      // Preferences table might not exist
    }
  }, [supabase, organizationId]);

  useEffect(() => {
    if (venueId && organizationId) {
      loadNotifications();
      loadPreferences();
    }
  }, [venueId, organizationId, loadNotifications, loadPreferences]);

  const markAsRead = useCallback(
    async (id: string) => {
      try {
        await (supabase as any)
          .from("notifications")
          .update({ read: true })
          .eq("id", id);
        setNotifications((prev) =>
          prev.map((n) => (n.id === id ? { ...n, read: true } : n))
        );
      } catch {
        // ignore
      }
    },
    [supabase]
  );

  const markAllAsRead = useCallback(async () => {
    try {
      await (supabase as any)
        .from("notifications")
        .update({ read: true })
        .eq("organization_id", organizationId)
        .eq("read", false);
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      act("All notifications marked as read");
    } catch {
      setError("Failed to mark all as read");
    }
  }, [supabase, organizationId, act]);

  const togglePreference = useCallback(
    async (type: string, channel: "email" | "push" | "sms" | "in_app") => {
      setPreferences((prev) =>
        prev.map((p) =>
          p.type === type ? { ...p, [channel]: !p[channel] } : p
        )
      );
      try {
        const { data: user } = await (supabase as any).auth.getUser();
        const userId = user?.user?.id;
        if (!userId) return;
        const pref = preferences.find((p) => p.type === type);
        if (pref) {
          await (supabase as any)
            .from("notification_preferences")
            .upsert({
              user_id: userId,
              organization_id: organizationId,
              type,
              [channel]: !pref[channel],
            }, { onConflict: "user_id, organization_id, type" });
        }
      } catch {
        // ignore
      }
    },
    [supabase, organizationId, preferences]
  );

  const filteredNotifications = useMemo(() => {
    let result = notifications;
    if (activeTab !== "all") {
      result = result.filter((n) => {
        if (activeTab === "alerts") return n.type === "alert";
        if (activeTab === "approvals") return n.type === "approval";
        if (activeTab === "system") return n.type === "system" || n.type === "reminder";
        return true;
      });
    }
    if (query) {
      const q = query.toLowerCase();
      result = result.filter(
        (n) =>
          n.title?.toLowerCase().includes(q) ||
          n.message?.toLowerCase().includes(q) ||
          n.category?.toLowerCase().includes(q)
      );
    }
    return result;
  }, [notifications, activeTab, query]);

  const unreadCount = notifications.filter((n) => !n.read).length;
  const tabs: { key: NotificationTab; label: string }[] = [
    { key: "all", label: "All" },
    { key: "alerts", label: "Venue Alerts" },
    { key: "approvals", label: "Approvals" },
    { key: "system", label: "System" },
  ];

  return (
    <main className="app-shell" style={{ "--accent": "#8b5cf6" } as React.CSSProperties}>
      <CommandSidebar
              venue={venueSlug}
              collapsed={false}
              mobileOpen={false}
              onToggleCollapse={() => {}}
              onMobileClose={() => {}}
            />
      <section className="workspace">
        <CommandHeader
          title="Notifications"
          subtitle="NOTIFICATION CENTER"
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

          {/* Header with actions */}
          <div className="flex items-center justify-between">
            <div className="flex gap-2">
              {tabs.map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={`px-4 py-2 rounded text-sm font-medium transition-colors ${
                    activeTab === tab.key
                      ? "bg-[#8b5cf6] text-white"
                      : "bg-[#222] text-gray-300 hover:bg-[#333]"
                  }`}
                >
                  {tab.label}
                  {tab.key === "all" && unreadCount > 0 && (
                    <span className="ml-2 px-1.5 py-0.5 bg-white/20 text-white text-[10px] rounded-full">
                      {unreadCount}
                    </span>
                  )}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <button
                onClick={markAllAsRead}
                disabled={unreadCount === 0}
                className="px-3 py-1.5 rounded text-xs bg-[#222] text-gray-300 hover:bg-[#333] disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Mark All Read
              </button>
              <button
                onClick={() => setShowPreferences(!showPreferences)}
                className="px-3 py-1.5 rounded text-xs bg-[#222] text-gray-300 hover:bg-[#333]"
              >
                {showPreferences ? "Hide Preferences" : "⚙ Preferences"}
              </button>
            </div>
          </div>

          {/* Preferences panel */}
          {showPreferences && (
            <div className="bg-[#1a1a1a] border border-[#333] rounded-lg p-6">
              <h3 className="text-white font-semibold mb-4">Notification Preferences</h3>
              <div className="space-y-3">
                <div className="grid grid-cols-5 gap-2 text-xs text-gray-500 uppercase tracking-wider pb-2 border-b border-[#333]">
                  <div>Type</div>
                  <div className="text-center">In-App</div>
                  <div className="text-center">Push</div>
                  <div className="text-center">Email</div>
                  <div className="text-center">SMS</div>
                </div>
                {preferences.map((pref) => (
                  <div key={pref.type} className="grid grid-cols-5 gap-2 items-center py-2 border-b border-[#222]">
                    <div>
                      <p className="text-sm text-white font-medium">{pref.label}</p>
                      <p className="text-[10px] text-gray-500">{pref.description}</p>
                    </div>
                    {(["in_app", "push", "email", "sms"] as const).map((channel) => (
                      <div key={channel} className="flex justify-center">
                        <button
                          onClick={() => togglePreference(pref.type, channel)}
                          className={`w-8 h-5 rounded-full transition-colors relative ${
                            pref[channel] ? "bg-[#8b5cf6]" : "bg-[#444]"
                          }`}
                        >
                          <span
                            className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform ${
                              pref[channel] ? "translate-x-[14px]" : "translate-x-0.5"
                            }`}
                          />
                        </button>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Notification list */}
          {loading ? (
            <div className="text-center py-12 text-gray-400">Loading notifications...</div>
          ) : filteredNotifications.length === 0 ? (
            <div className="text-center py-12 bg-[#1a1a1a] border border-[#333] rounded text-gray-400">
              <p className="text-3xl mb-3">🔔</p>
              <p className="text-sm">
                {activeTab === "all"
                  ? "No notifications yet. New alerts will appear here as they arrive."
                  : `No ${activeTab} notifications at this time.`}
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {filteredNotifications.map((notification) => {
                const isUnread = !notification.read;
                const priority = notification.priority || "normal";
                const pColor = priorityColors[priority] || priorityColors.normal;
                const icon = typeIcons[notification.type] || "🔔";

                return (
                  <div
                    key={notification.id}
                    onClick={() => !notification.read && markAsRead(notification.id)}
                    className={`rounded-lg border transition-colors cursor-pointer ${
                      isUnread
                        ? "bg-[#1a1a1a] border-l-4 hover:border-[#8b5cf6]"
                        : "bg-[#111] border-[#222] hover:border-[#333]"
                    }`}
                    style={isUnread ? { borderLeftColor: pColor } : {}}
                  >
                    <div className="p-4">
                      <div className="flex items-start gap-3">
                        <span className="text-lg flex-shrink-0 mt-0.5">{icon}</span>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <p className={`text-sm ${isUnread ? "text-white font-semibold" : "text-gray-300"}`}>
                              {notification.title}
                            </p>
                            {isUnread && <span className="w-2 h-2 rounded-full" style={{ backgroundColor: pColor }} />}
                            {notification.priority === "critical" && (
                              <span className="px-1.5 py-0.5 bg-[#ef4444]/20 text-[#ef4444] text-[9px] font-bold rounded uppercase">
                                Critical
                              </span>
                            )}
                            <span className="text-[10px] text-gray-500 ml-auto flex-shrink-0">
                              {notification.created_at
                                ? new Date(notification.created_at).toLocaleString("en-US", {
                                    month: "short",
                                    day: "numeric",
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  })
                                : ""}
                            </span>
                          </div>
                          <p className="text-xs text-gray-400 mt-1">{notification.message}</p>
                          <div className="flex items-center gap-2 mt-2">
                            <span className="text-[10px] text-gray-500 uppercase tracking-wider">{notification.category}</span>
                            {notification.actor_name && (
                              <span className="text-[10px] text-gray-500">by {notification.actor_name}</span>
                            )}
                            <span
                              className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase"
                              style={{ backgroundColor: `${pColor}20`, color: pColor }}
                            >
                              {priority}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Summary footer */}
          {!loading && notifications.length > 0 && (
            <div className="text-center text-xs text-gray-500 pt-2 border-t border-[#222]">
              Showing {filteredNotifications.length} of {notifications.length} notifications
              {unreadCount > 0 && ` · ${unreadCount} unread`}
            </div>
          )}
        </PageWrapper>
      </section>

      {toast && (
        <div className="toast fixed bottom-4 right-4 rounded border border-[#8b5cf6] bg-[#111] px-4 py-3 font-medium text-[#8b5cf6] shadow-lg">
          ✓ {toast}
        </div>
      )}
    </main>
  );
}