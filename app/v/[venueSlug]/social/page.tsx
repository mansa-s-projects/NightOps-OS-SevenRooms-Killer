"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { useSupabaseClient } from "@/lib/hooks/useSupabaseClient";
import { CommandSidebar } from "@/components/layout/CommandSidebar";
import { CommandHeader } from "@/components/layout/CommandHeader";
import { PageWrapper } from "@/components/layout/PageWrapper";

type SocialTab = "campaigns" | "calendar" | "inbox" | "mentions" | "analytics" | "publishing";

interface Campaign {
  id: string;
  name: string;
  platform: string;
  status: string;
  budget: number;
  spent: number;
  impressions: number;
  clicks: number;
  conversions: number;
  starts_at: string;
  ends_at: string;
}

interface CalendarPost {
  id: string;
  title: string;
  platform: string;
  scheduled_at: string;
  status: string;
  content_preview: string;
}

interface InboxMessage {
  id: string;
  platform: string;
  sender: string;
  message: string;
  timestamp: string;
  read: boolean;
}

interface Mention {
  id: string;
  platform: string;
  username: string;
  content: string;
  sentiment: "positive" | "negative" | "neutral";
  timestamp: string;
}

interface AnalyticsMetric {
  label: string;
  value: string;
  change: string;
  trend: "up" | "down" | "neutral";
}

export default function SocialPage() {
  const params = useParams();
  const router = useRouter();
  const supabase = useSupabaseClient();
  const venueSlug = (params?.venueSlug as string) || "ora";

  const [activeTab, setActiveTab] = useState<SocialTab>("campaigns");
  const [query, setQuery] = useState("");
  const [venueId, setVenueId] = useState("");
  const [organizationId, setOrganizationId] = useState("");
  const [error, setError] = useState("");

  // Data states
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [calendarPosts, setCalendarPosts] = useState<CalendarPost[]>([]);
  const [inboxMessages, setInboxMessages] = useState<InboxMessage[]>([]);
  const [mentions, setMentions] = useState<Mention[]>([]);
  const [loading, setLoading] = useState(true);
  const [platformFilter, setPlatformFilter] = useState<string>("all");

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<"campaign" | "post" | "reply">("campaign");
  const [formData, setFormData] = useState({
    name: "",
    platform: "instagram",
    budget: 1000,
    title: "",
    content_preview: "",
    scheduled_at: "",
    message: "",
  });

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

  const loadCampaigns = useCallback(async () => {
    if (!venueId || !organizationId) return;
    try {
      setLoading(true);
      const { data } = await (supabase as any)
        .from("social_campaigns")
        .select("*")
        .eq("venue_id", venueId)
        .order("created_at", { ascending: false })
        .limit(50);
      setCampaigns(data || []);
    } catch (err) {
      setError("Failed to load campaigns");
    } finally {
      setLoading(false);
    }
  }, [supabase, venueId, organizationId]);

  const loadCalendar = useCallback(async () => {
    if (!venueId) return;
    try {
      const { data } = await (supabase as any)
        .from("social_calendar")
        .select("*")
        .eq("venue_id", venueId)
        .order("scheduled_at", { ascending: true })
        .limit(50);
      setCalendarPosts(data || []);
    } catch {
      // Table might not exist yet
    }
  }, [supabase, venueId]);

  const loadInbox = useCallback(async () => {
    if (!venueId) return;
    try {
      const { data } = await (supabase as any)
        .from("social_inbox")
        .select("*")
        .eq("venue_id", venueId)
        .order("timestamp", { ascending: false })
        .limit(100);
      setInboxMessages(data || []);
    } catch {
      // Table might not exist yet
    }
  }, [supabase, venueId]);

  const loadMentions = useCallback(async () => {
    if (!venueId) return;
    try {
      const { data } = await (supabase as any)
        .from("social_mentions")
        .select("*")
        .eq("venue_id", venueId)
        .order("timestamp", { ascending: false })
        .limit(50);
      setMentions(data || []);
    } catch {
      // Table might not exist yet
    }
  }, [supabase, venueId]);

  useEffect(() => {
    if (venueId) {
      loadCampaigns();
      loadCalendar();
      loadInbox();
      loadMentions();
    }
  }, [venueId, loadCampaigns, loadCalendar, loadInbox, loadMentions]);

  const handleSaveCampaign = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!formData.name) {
        setError("Campaign name is required");
        return;
      }
      try {
        await (supabase as any).from("social_campaigns").insert({
          organization_id: organizationId,
          venue_id: venueId,
          name: formData.name,
          platform: formData.platform,
          budget: formData.budget,
          status: "draft",
        });
        setIsModalOpen(false);
        setFormData({ name: "", platform: "instagram", budget: 1000, title: "", content_preview: "", scheduled_at: "", message: "" });
        loadCampaigns();
      } catch (err) {
        setError("Failed to create campaign");
      }
    },
    [formData, supabase, organizationId, venueId, loadCampaigns]
  );

  const handleSavePost = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!formData.title || !formData.scheduled_at) {
        setError("Title and scheduled date are required");
        return;
      }
      try {
        await (supabase as any).from("social_calendar").insert({
          organization_id: organizationId,
          venue_id: venueId,
          title: formData.title,
          platform: formData.platform,
          content_preview: formData.content_preview,
          scheduled_at: formData.scheduled_at,
          status: "scheduled",
        });
        setIsModalOpen(false);
        setFormData({ name: "", platform: "instagram", budget: 1000, title: "", content_preview: "", scheduled_at: "", message: "" });
        loadCalendar();
      } catch (err) {
        setError("Failed to schedule post");
      }
    },
    [formData, supabase, organizationId, venueId, loadCalendar]
  );

  const markAsRead = useCallback(
    async (id: string) => {
      try {
        await (supabase as any)
          .from("social_inbox")
          .update({ read: true })
          .eq("id", id);
        loadInbox();
      } catch {
        // ignore
      }
    },
    [supabase, loadInbox]
  );

  const filteredCampaigns = useMemo(() => {
    let result = campaigns;
    if (query) {
      result = result.filter((c) =>
        c.name?.toLowerCase().includes(query.toLowerCase()) ||
        c.platform?.toLowerCase().includes(query.toLowerCase())
      );
    }
    if (platformFilter !== "all") {
      result = result.filter((c) => c.platform === platformFilter);
    }
    return result;
  }, [campaigns, query, platformFilter]);

  const tabs: { key: SocialTab; label: string; icon: string }[] = [
    { key: "campaigns", label: "Campaigns", icon: "📢" },
    { key: "calendar", label: "Content Calendar", icon: "📅" },
    { key: "inbox", label: "Social Inbox", icon: "💬" },
    { key: "mentions", label: "Mentions", icon: "🔖" },
    { key: "analytics", label: "Analytics", icon: "📊" },
    { key: "publishing", label: "Publishing", icon: "🚀" },
  ];

  const analyticsMetrics: AnalyticsMetric[] = [
    { label: "Total Followers", value: "12,847", change: "+8.2%", trend: "up" },
    { label: "Engagement Rate", value: "4.3%", change: "+1.1%", trend: "up" },
    { label: "Weekly Impressions", value: "284K", change: "+12.5%", trend: "up" },
    { label: "Conversion Rate", value: "2.1%", change: "-0.3%", trend: "down" },
    { label: "Avg. Response Time", value: "14m", change: "-3m", trend: "up" },
    { label: "Active Campaigns", value: "6", change: "+2", trend: "up" },
  ];

  const unreadCount = inboxMessages.filter((m) => !m.read).length;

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
          title="Social Command"
          subtitle="CAMPAIGNS & CONTENT"
          query={query}
          onQueryChange={setQuery}
          onAlertsClick={() => {}}
          onQuickActionClick={() => {
            setModalMode("campaign");
            setFormData({ name: "", platform: "instagram", budget: 1000, title: "", content_preview: "", scheduled_at: "", message: "" });
            setIsModalOpen(true);
          }}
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
                {tab.key === "inbox" && unreadCount > 0 && (
                  <span className="ml-2 px-1.5 py-0.5 bg-red-500 text-white text-[10px] rounded-full">
                    {unreadCount}
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* Campaigns Tab */}
          {activeTab === "campaigns" && (
            <div className="flex flex-col gap-4">
              <div className="flex justify-between items-center">
                <div className="flex gap-2">
                  <button
                    onClick={() => setPlatformFilter("all")}
                    className={`px-3 py-1.5 rounded text-xs font-medium ${platformFilter === "all" ? "bg-[#d8aa55] text-black" : "bg-[#222] text-gray-300"}`}
                  >
                    All
                  </button>
                  {["instagram", "facebook", "tiktok", "twitter"].map((p) => (
                    <button
                      key={p}
                      onClick={() => setPlatformFilter(p)}
                      className={`px-3 py-1.5 rounded text-xs font-medium capitalize ${platformFilter === p ? "bg-[#d8aa55] text-black" : "bg-[#222] text-gray-300"}`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
                <button
                  onClick={() => {
                    setModalMode("campaign");
                    setFormData({ name: "", platform: "instagram", budget: 1000, title: "", content_preview: "", scheduled_at: "", message: "" });
                    setIsModalOpen(true);
                  }}
                  className="px-4 py-2 bg-[#d8aa55] text-black font-medium rounded text-sm hover:bg-[#e8bb66]"
                >
                  + New Campaign
                </button>
              </div>

              {loading ? (
                <div className="text-center py-12 text-gray-400">Loading campaigns...</div>
              ) : filteredCampaigns.length === 0 ? (
                <div className="text-center py-12 bg-[#1a1a1a] border border-[#333] rounded text-gray-400">
                  No campaigns found. Create your first campaign to get started.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {filteredCampaigns.map((campaign) => (
                    <div
                      key={campaign.id}
                      className="bg-[#1a1a1a] border border-[#333] rounded-lg p-5 hover:border-[#d8aa55]/40 transition-colors"
                    >
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <h3 className="text-white font-semibold">{campaign.name}</h3>
                          <span className="text-xs text-gray-500 uppercase tracking-wider">{campaign.platform}</span>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                            campaign.status === "active"
                              ? "bg-[#57c98a]/20 text-[#57c98a]"
                              : campaign.status === "draft"
                              ? "bg-[#f59e0b]/20 text-[#f59e0b]"
                              : campaign.status === "completed"
                              ? "bg-[#3b82f6]/20 text-[#3b82f6]"
                              : "bg-[#6b7280]/20 text-[#6b7280]"
                          }`}
                        >
                          {campaign.status}
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-3 text-xs">
                        <div>
                          <span className="text-gray-500">Budget</span>
                          <p className="text-white font-medium">AED {(campaign.budget || 0).toLocaleString()}</p>
                        </div>
                        <div>
                          <span className="text-gray-500">Spent</span>
                          <p className="text-white font-medium">AED {(campaign.spent || 0).toLocaleString()}</p>
                        </div>
                        <div>
                          <span className="text-gray-500">ROI</span>
                          <p className="text-white font-medium">
                            {campaign.spent ? `${Math.round(((campaign.conversions || 0) / campaign.spent) * 1000)}x` : "—"}
                          </p>
                        </div>
                      </div>
                      <div className="mt-3 pt-3 border-t border-[#333] grid grid-cols-3 gap-3 text-xs">
                        <div>
                          <span className="text-gray-500">Impressions</span>
                          <p className="text-white">{(campaign.impressions || 0).toLocaleString()}</p>
                        </div>
                        <div>
                          <span className="text-gray-500">Clicks</span>
                          <p className="text-white">{(campaign.clicks || 0).toLocaleString()}</p>
                        </div>
                        <div>
                          <span className="text-gray-500">Conversions</span>
                          <p className="text-white">{campaign.conversions || 0}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Calendar Tab */}
          {activeTab === "calendar" && (
            <div className="flex flex-col gap-4">
              <div className="flex justify-between items-center">
                <h2 className="text-lg font-semibold text-white">Content Calendar</h2>
                <button
                  onClick={() => {
                    setModalMode("post");
                    setFormData({ name: "", platform: "instagram", budget: 1000, title: "", content_preview: "", scheduled_at: "", message: "" });
                    setIsModalOpen(true);
                  }}
                  className="px-4 py-2 bg-[#d8aa55] text-black font-medium rounded text-sm"
                >
                  + Schedule Post
                </button>
              </div>

              {calendarPosts.length === 0 ? (
                <div className="text-center py-12 bg-[#1a1a1a] border border-[#333] rounded text-gray-400">
                  No scheduled posts. Add your first content to the calendar.
                </div>
              ) : (
                <div className="bg-[#1a1a1a] border border-[#333] rounded-lg overflow-hidden">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-[#333] text-gray-500 text-xs uppercase tracking-wider">
                        <th className="text-left px-4 py-3">Title</th>
                        <th className="text-left px-4 py-3">Platform</th>
                        <th className="text-left px-4 py-3">Scheduled</th>
                        <th className="text-left px-4 py-3">Status</th>
                        <th className="text-left px-4 py-3">Preview</th>
                      </tr>
                    </thead>
                    <tbody>
                      {calendarPosts.map((post) => (
                        <tr key={post.id} className="border-b border-[#222] hover:bg-[#2222] transition-colors">
                          <td className="px-4 py-3 text-white font-medium">{post.title}</td>
                          <td className="px-4 py-3">
                            <span className="text-gray-300 capitalize">{post.platform}</span>
                          </td>
                          <td className="px-4 py-3 text-gray-300">
                            {post.scheduled_at ? new Date(post.scheduled_at).toLocaleDateString("en-US", {
                              month: "short", day: "numeric", hour: "2-digit", minute: "2-digit",
                            }) : "—"}
                          </td>
                          <td className="px-4 py-3">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                              post.status === "published"
                                ? "bg-[#57c98a]/20 text-[#57c98a]"
                                : post.status === "scheduled"
                                ? "bg-[#d8aa55]/20 text-[#d8aa55]"
                                : "bg-[#6b7280]/20 text-[#6b7280]"
                            }`}>
                              {post.status}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-gray-400 max-w-[200px] truncate">
                            {post.content_preview || "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* Inbox Tab */}
          {activeTab === "inbox" && (
            <div className="flex flex-col gap-4">
              <div className="flex items-center gap-3">
                <h2 className="text-lg font-semibold text-white">Social Inbox</h2>
                {unreadCount > 0 && (
                  <span className="px-2 py-0.5 bg-red-500/20 text-red-400 text-xs rounded-full">
                    {unreadCount} unread
                  </span>
                )}
              </div>

              {inboxMessages.length === 0 ? (
                <div className="text-center py-12 bg-[#1a1a1a] border border-[#333] rounded text-gray-400">
                  No messages yet. Messages from social platforms will appear here.
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  {inboxMessages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`p-4 rounded-lg border cursor-pointer transition-colors ${
                        msg.read
                          ? "bg-[#111] border-[#222] hover:border-[#333]"
                          : "bg-[#1a1a1a] border-[#d8aa55]/40 hover:border-[#d8aa55]"
                      }`}
                      onClick={() => !msg.read && markAsRead(msg.id)}
                    >
                      <div className="flex justify-between items-start mb-1">
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-gray-500 uppercase">{msg.platform}</span>
                          <span className="text-white font-medium">{msg.sender}</span>
                          {!msg.read && <span className="w-2 h-2 bg-[#d8aa55] rounded-full" />}
                        </div>
                        <span className="text-xs text-gray-500">
                          {msg.timestamp ? new Date(msg.timestamp).toLocaleDateString() : "—"}
                        </span>
                      </div>
                      <p className="text-sm text-gray-300 mt-1">{msg.message}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Mentions Tab */}
          {activeTab === "mentions" && (
            <div className="flex flex-col gap-4">
              <h2 className="text-lg font-semibold text-white">Brand Mentions</h2>
              {mentions.length === 0 ? (
                <div className="text-center py-12 bg-[#1a1a1a] border border-[#333] rounded text-gray-400">
                  No mentions found yet.
                </div>
              ) : (
                <div className="bg-[#1a1a1a] border border-[#333] rounded-lg overflow-hidden">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-[#333] text-gray-500 text-xs uppercase tracking-wider">
                        <th className="text-left px-4 py-3">Platform</th>
                        <th className="text-left px-4 py-3">User</th>
                        <th className="text-left px-4 py-3">Content</th>
                        <th className="text-center px-4 py-3">Sentiment</th>
                        <th className="text-left px-4 py-3">Time</th>
                      </tr>
                    </thead>
                    <tbody>
                      {mentions.map((m) => (
                        <tr key={m.id} className="border-b border-[#222] hover:bg-[#2222] transition-colors">
                          <td className="px-4 py-3 text-gray-300 capitalize">{m.platform}</td>
                          <td className="px-4 py-3 text-white font-medium">@{m.username}</td>
                          <td className="px-4 py-3 text-gray-300 max-w-[300px] truncate">{m.content}</td>
                          <td className="px-4 py-3 text-center">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                              m.sentiment === "positive"
                                ? "bg-[#57c98a]/20 text-[#57c98a]"
                                : m.sentiment === "negative"
                                ? "bg-[#ef4444]/20 text-[#ef4444]"
                                : "bg-[#f59e0b]/20 text-[#f59e0b]"
                            }`}>
                              {m.sentiment}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-gray-500 text-xs">
                            {m.timestamp ? new Date(m.timestamp).toLocaleDateString() : "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* Analytics Tab */}
          {activeTab === "analytics" && (
            <div className="flex flex-col gap-6">
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {analyticsMetrics.map((metric) => (
                  <div key={metric.label} className="bg-[#1a1a1a] border border-[#333] rounded-lg p-5">
                    <span className="text-xs text-gray-500 uppercase tracking-wider">{metric.label}</span>
                    <p className="text-2xl font-bold text-white mt-1">{metric.value}</p>
                    <span className={`text-xs font-medium ${
                      metric.trend === "up" ? "text-[#57c98a]" : metric.trend === "down" ? "text-[#ef4444]" : "text-gray-400"
                    }`}>
                      {metric.change}
                    </span>
                  </div>
                ))}
              </div>

              <div className="bg-[#1a1a1a] border border-[#333] rounded-lg p-6">
                <h3 className="text-white font-semibold mb-4">Platform Overview</h3>
                <div className="space-y-4">
                  {[
                    { platform: "Instagram", followers: "5,234", engagement: "5.1%", posts: 24 },
                    { platform: "TikTok", followers: "4,891", engagement: "7.3%", posts: 18 },
                    { platform: "Facebook", followers: "2,142", engagement: "2.4%", posts: 12 },
                    { platform: "Twitter/X", followers: "580", engagement: "3.8%", posts: 45 },
                  ].map((p) => (
                    <div key={p.platform} className="flex items-center gap-4 p-3 rounded bg-[#222]">
                      <div className="w-24 font-medium text-white">{p.platform}</div>
                      <div className="flex-1 grid grid-cols-3 gap-2 text-xs">
                        <div>
                          <span className="text-gray-500">Followers</span>
                          <p className="text-white">{p.followers}</p>
                        </div>
                        <div>
                          <span className="text-gray-500">Engagement</span>
                          <p className="text-white">{p.engagement}</p>
                        </div>
                        <div>
                          <span className="text-gray-500">Posts</span>
                          <p className="text-white">{p.posts}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Publishing Tab */}
          {activeTab === "publishing" && (
            <div className="flex flex-col gap-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-[#1a1a1a] border border-[#333] rounded-lg p-6">
                  <h3 className="text-white font-semibold mb-3">Quick Publish</h3>
                  <p className="text-sm text-gray-400 mb-4">Create and publish content directly to your connected social platforms.</p>
                  <button
                    onClick={() => {
                      setModalMode("post");
                      setFormData({ name: "", platform: "instagram", budget: 1000, title: "", content_preview: "", scheduled_at: "", message: "" });
                      setIsModalOpen(true);
                    }}
                    className="w-full px-4 py-2 bg-[#d8aa55] text-black font-medium rounded text-sm hover:bg-[#e8bb66]"
                  >
                    Create Post
                  </button>
                </div>
                <div className="bg-[#1a1a1a] border border-[#333] rounded-lg p-6">
                  <h3 className="text-white font-semibold mb-3">Auto-Publish Rules</h3>
                  <p className="text-sm text-gray-400 mb-4">Configure automated publishing rules and content approval workflows.</p>
                  <div className="space-y-2">
                    {[
                      { label: "Auto-approve from calendar", enabled: true },
                      { label: "Require approval for promotions", enabled: false },
                      { label: "Cross-post to all platforms", enabled: true },
                    ].map((rule) => (
                      <div key={rule.label} className="flex items-center justify-between p-2 rounded bg-[#222]">
                        <span className="text-sm text-gray-300">{rule.label}</span>
                        <span className={`px-2 py-0.5 text-[10px] font-bold rounded ${
                          rule.enabled ? "bg-[#57c98a]/20 text-[#57c98a]" : "bg-[#6b7280]/20 text-[#6b7280]"
                        }`}>
                          {rule.enabled ? "ON" : "OFF"}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              <div className="bg-[#1a1a1a] border border-[#333] rounded-lg p-6">
                <h3 className="text-white font-semibold mb-3">Connected Accounts</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {["Instagram", "TikTok", "Facebook", "Twitter/X"].map((p) => (
                    <div key={p} className="p-3 rounded bg-[#222] text-center">
                      <p className="text-white font-medium text-sm">{p}</p>
                      <p className="text-[10px] text-[#57c98a] mt-1">● Connected</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </PageWrapper>
      </section>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-md bg-[#1a1a1a] rounded-lg shadow-xl border border-[#333] p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-white">
                {modalMode === "campaign" ? "New Campaign" : modalMode === "post" ? "Schedule Post" : "Reply"}
              </h2>
              <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-white text-xl">✕</button>
            </div>

            <form onSubmit={modalMode === "campaign" ? handleSaveCampaign : handleSavePost} className="space-y-4">
              {modalMode === "campaign" && (
                <>
                  <div>
                    <label className="block text-xs font-medium text-gray-400 mb-1">Campaign Name *</label>
                    <input
                      type="text"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm"
                      required
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-gray-400 mb-1">Platform</label>
                      <select
                        value={formData.platform}
                        onChange={(e) => setFormData({ ...formData, platform: e.target.value })}
                        className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm"
                      >
                        <option value="instagram">Instagram</option>
                        <option value="facebook">Facebook</option>
                        <option value="tiktok">TikTok</option>
                        <option value="twitter">Twitter/X</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-400 mb-1">Budget (AED)</label>
                      <input
                        type="number"
                        value={formData.budget}
                        onChange={(e) => setFormData({ ...formData, budget: parseInt(e.target.value) })}
                        className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm"
                      />
                    </div>
                  </div>
                </>
              )}

              {modalMode === "post" && (
                <>
                  <div>
                    <label className="block text-xs font-medium text-gray-400 mb-1">Post Title *</label>
                    <input
                      type="text"
                      value={formData.title}
                      onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                      className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-400 mb-1">Content Preview</label>
                    <textarea
                      value={formData.content_preview}
                      onChange={(e) => setFormData({ ...formData, content_preview: e.target.value })}
                      className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm"
                      rows={3}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-gray-400 mb-1">Platform</label>
                      <select
                        value={formData.platform}
                        onChange={(e) => setFormData({ ...formData, platform: e.target.value })}
                        className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm"
                      >
                        <option value="instagram">Instagram</option>
                        <option value="facebook">Facebook</option>
                        <option value="tiktok">TikTok</option>
                        <option value="twitter">Twitter/X</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-400 mb-1">Schedule Date *</label>
                      <input
                        type="datetime-local"
                        value={formData.scheduled_at}
                        onChange={(e) => setFormData({ ...formData, scheduled_at: e.target.value })}
                        className="w-full px-3 py-2 bg-[#222] border border-[#444] rounded text-white text-sm"
                        required
                      />
                    </div>
                  </div>
                </>
              )}

              <div className="flex gap-3 justify-end pt-4 border-t border-[#333]">
                <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-sm text-gray-300 hover:text-white">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 text-sm rounded bg-[#d8aa55] text-black font-medium hover:bg-[#e8bb66]">
                  {modalMode === "campaign" ? "Create Campaign" : "Schedule Post"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}