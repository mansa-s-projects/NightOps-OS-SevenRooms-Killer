"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useSupabaseClient } from "@/lib/hooks/useSupabaseClient";
import { CommandHeader } from "@/components/layout/CommandHeader";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { DJBoard } from "@/components/show-command/DJBoard";
import { ChampagneTeamView } from "@/components/show-command/ChampagneTeamView";
import { ShowAnalytics } from "@/components/show-command/ShowAnalytics";
import { ShowRequestModal } from "@/components/show-command/ShowRequestModal";
import { AddSongRequestModal } from "@/components/show-command/AddSongRequestModal";
import { EmbeddedMediaPlayer } from "@/components/show-command/EmbeddedMediaPlayer";
import { MultiScreenControl } from "@/components/show-command/MultiScreenControl";
import { SongRequestQueue } from "@/components/show-command/SongRequestQueue";
import { ShowTimeline } from "@/components/show-command/ShowTimeline";
import { LiveCommunications } from "@/components/show-command/LiveCommunications";
import { DigitalTwinSummary } from "@/components/show-command/DigitalTwinSummary";
import { NightlyCommandBrief } from "@/components/show-command/NightlyCommandBrief";
import type { ShowRequestFormData } from "@/components/show-command/ShowRequestModal";
import {
  ShowRequestsRepository,
  ShowRequestTracksRepository,
  SongRequestsRepository,
  NowPlayingSessionsRepository,
  DisplayCommandsRepository,
  resolveVenue,
  type NowPlayingSessionRow,
  type SongRequestRow,
} from "@/lib/repositories/show-command-repository";

type TabKey = "control-room" | "song-queue" | "dj-board" | "champagne-team" | "multi-screen" | "timeline" | "history" | "analytics";

interface TabDef {
  key: TabKey;
  label: string;
  icon: string;
}

const TABS: TabDef[] = [
  { key: "control-room", label: "Control Room", icon: "🎛" },
  { key: "song-queue", label: "Song Requests", icon: "🎵" },
  { key: "dj-board", label: "DJ Console", icon: "🎧" },
  { key: "champagne-team", label: "Champagne Parade", icon: "🥂" },
  { key: "multi-screen", label: "Venue Screens", icon: "📺" },
  { key: "timeline", label: "Timeline", icon: "⏱" },
  { key: "history", label: "History", icon: "◷" },
  { key: "analytics", label: "Analytics", icon: "▥" },
];

export default function ShowCommandControlRoomPage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const supabase = useSupabaseClient();
  const venueSlug = (params?.venueSlug as string) || "ora";

  // ── Tab state from URL ──
  const activeTab = (searchParams?.get("tab") as TabKey) || "control-room";
  const setActiveTab = useCallback(
    (tab: TabKey) => {
      const sp = new URLSearchParams(searchParams?.toString() || "");
      sp.set("tab", tab);
      router.push(`/v/${venueSlug}/show-command?${sp.toString()}`);
    },
    [router, venueSlug, searchParams]
  );

  // ── Venue resolution ──
  const [venueId, setVenueId] = useState("");
  const [organizationId, setOrganizationId] = useState("");
  const [venueLoading, setVenueLoading] = useState(true);
  const [venueError, setVenueError] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const result = await resolveVenue(supabase, venueSlug);
        if (result) {
          setVenueId(result.venueId);
          setOrganizationId(result.organizationId);
        } else {
          setVenueError("Venue not found");
        }
      } catch {
        setVenueError("Failed to load venue");
      } finally {
        setVenueLoading(false);
      }
    })();
  }, [venueSlug, supabase]);

  // ── Shared state ──
  const [query, setQuery] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [showAddSongModal, setShowAddSongModal] = useState(false);
  const [modalLoading, setModalLoading] = useState(false);

  // Now Playing State
  const [nowPlaying, setNowPlaying] = useState<NowPlayingSessionRow | null>(null);

  // Fetch Now Playing
  const loadControlRoomData = useCallback(async () => {
    if (!venueId || !organizationId) return;
    try {
      const np = await NowPlayingSessionsRepository.getCurrent(supabase, venueId);
      setNowPlaying(np);
    } catch {
      console.error("Failed to load control room state");
    }
  }, [venueId, organizationId, supabase]);

  useEffect(() => {
    if (venueId && organizationId) {
      loadControlRoomData();

      // Realtime subscription for Now Playing updates
      const channel = supabase
        .channel(`control-room-np-${venueId}`)
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "now_playing_sessions", filter: `venue_id=eq.${venueId}` },
          (payload: any) => {
            if (payload.new && !payload.new.ended_at) {
              setNowPlaying(payload.new as NowPlayingSessionRow);
            }
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    }
  }, [venueId, organizationId, loadControlRoomData, supabase]);

  // Handlers
  const handleCreateShow = async (formData: ShowRequestFormData) => {
    if (!venueId || !organizationId) throw new Error("Venue not resolved");
    setModalLoading(true);
    try {
      const show = await ShowRequestsRepository.create(supabase, {
        organization_id: organizationId,
        venue_id: venueId,
        event_id: null,
        reservation_id: null,
        guest_id: null,
        table_id: null,
        show_type: formData.show_type,
        occasion: formData.occasion || null,
        package_name: formData.package_name || null,
        bottle_count: formData.bottle_count,
        guest_message: formData.guest_message || null,
        preferred_start_at: formData.preferred_start_at ? new Date(formData.preferred_start_at).toISOString() : null,
        priority: formData.priority,
        status: "pending_approval",
        approval_status: "pending",
        payment_verified: false,
        requested_by: null,
        approved_by: null,
        approved_at: null,
        dj_user_id: null,
        assigned_team_id: null,
        started_at: null,
        completed_at: null,
        cancelled_at: null,
      } as any);

      for (const track of formData.tracks) {
        await ShowRequestTracksRepository.create(supabase, {
          show_request_id: show.id,
          title: track.title,
          artist: track.artist,
          source_platform: track.source_url ? "youtube" : "manual",
          source_url: track.source_url || null,
          source_id: null,
          thumbnail_url: null,
          duration_seconds: null,
          version_label: null,
          explicit_status: "unknown",
          selected_by: null,
        } as any);
      }

      await loadControlRoomData();
      setShowModal(false);
    } catch (err) {
      console.error("Failed to create show:", err);
      throw err;
    } finally {
      setModalLoading(false);
    }
  };

  const handleAddSongRequest = async (formData: {
    guest_name: string;
    table_number: string;
    reservation_ref: string;
    song_title: string;
    artist: string;
    source_url: string;
    celebration_type: string;
    dedication_message: string;
    priority: number;
  }) => {
    if (!venueId || !organizationId) return;
    await SongRequestsRepository.createPublic(supabase, {
      organization_id: organizationId,
      venue_id: venueId,
      show_request_id: null,
      guest_name: formData.guest_name,
      guest_phone: null,
      table_number: formData.table_number || null,
      reservation_ref: formData.reservation_ref || null,
      song_title: formData.song_title,
      artist: formData.artist,
      source_url: formData.source_url || null,
      youtube_video_id: null,
      embeddable: true,
      thumbnail_url: null,
      duration_seconds: null,
      dedication_message: formData.dedication_message || null,
      celebration_type: formData.celebration_type,
      request_notes: null,
      status: "approved",
    });
    await loadControlRoomData();
  };

  const handleLaunchTVMode = () => {
    window.open(`/v/${venueSlug}/show-command/display`, "_blank");
  };

  const handleOpenQRPortal = () => {
    window.open(`/request-song/${venueSlug}`, "_blank");
  };

  const handleEmergencyHide = async () => {
    if (!venueId || !organizationId) return;
    await DisplayCommandsRepository.sendCommand(supabase, {
      organization_id: organizationId,
      venue_id: venueId,
      command_type: "emergency_hide",
    });
  };

  const handleSelectTrackForPlayer = (song: SongRequestRow) => {
    setNowPlaying({
      id: song.id,
      organization_id: organizationId,
      venue_id: venueId,
      event_id: null,
      track_title: song.song_title,
      artist: song.artist,
      source_url: song.source_url,
      source_platform: "youtube",
      started_at: new Date().toISOString(),
      duration_seconds: song.duration_seconds || 240,
      show_request_id: song.show_request_id,
      set_by: null,
      ended_at: null,
    });
  };

  if (venueLoading) {
    return (
      <section className="workspace">
        <CommandHeader title="Show Command" subtitle="LIVE CONTROL ROOM" query={query} onQueryChange={setQuery} onAlertsClick={() => {}} />
        <PageWrapper style={{ padding: "40px" }}>
          <div className="flex items-center justify-center py-20 text-gray-400 text-sm">Loading Stage Control Room...</div>
        </PageWrapper>
      </section>
    );
  }

  if (venueError) {
    return (
      <section className="workspace">
        <CommandHeader title="Show Command" subtitle="LIVE CONTROL ROOM" query={query} onQueryChange={setQuery} onAlertsClick={() => {}} />
        <PageWrapper style={{ padding: "40px" }}>
          <div className="text-red-400 text-center py-20 text-sm">{venueError}</div>
        </PageWrapper>
      </section>
    );
  }

  return (
    <section className="workspace select-none">
      <CommandHeader
        title="Show Command"
        subtitle="ENTERTAINMENT CONTROL ROOM"
        query={query}
        onQueryChange={setQuery}
        onAlertsClick={() => {}}
        actions={
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowAddSongModal(true)}
              className="px-3 py-1.5 text-xs rounded bg-[#d8aa55]/20 border border-[#d8aa55]/40 text-[#d8aa55] font-bold hover:bg-[#d8aa55]/30 transition-colors flex items-center gap-1.5"
            >
              🎵 Add Song Request
            </button>
            <button
              onClick={handleLaunchTVMode}
              className="px-3 py-1.5 text-xs rounded bg-[#1a1c1e] border border-[#333] text-gray-300 font-medium hover:text-white transition-colors flex items-center gap-1.5"
            >
              📺 Launch TV Mode
            </button>
            <button
              onClick={handleOpenQRPortal}
              className="px-3 py-1.5 text-xs rounded bg-[#1a1c1e] border border-[#333] text-gray-300 font-medium hover:text-white transition-colors"
            >
              📱 Guest QR Form
            </button>
            <button
              onClick={handleEmergencyHide}
              className="px-3 py-1.5 text-xs rounded bg-red-500/20 border border-red-500/40 text-red-400 font-bold hover:bg-red-500/30 transition-colors"
            >
              🛑 Emergency Blank
            </button>
            <button
              onClick={() => setShowModal(true)}
              className="px-3 py-1.5 text-xs rounded bg-[#d8aa55] text-black font-extrabold hover:bg-[#e8ba65] transition-colors"
            >
              ＋ New Show Request
            </button>
          </div>
        }
      />

      <PageWrapper style={{ padding: "0", display: "flex", flexDirection: "column", height: "100%" }}>
        {/* Tab Navigation */}
        <div
          className="flex gap-0 border-b border-[#ffffff0d] overflow-x-auto px-6 shrink-0"
          style={{ backgroundColor: "#0b0d0e" }}
        >
          {TABS.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex items-center gap-1.5 px-4 py-3 text-xs font-semibold uppercase tracking-wider whitespace-nowrap transition-colors border-b-2 ${
                activeTab === tab.key
                  ? "text-[#d8aa55] border-[#d8aa55]"
                  : "text-gray-500 border-transparent hover:text-gray-300 hover:border-gray-500"
              }`}
            >
              <span>{tab.icon}</span>
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div className="flex-1 p-6 overflow-y-auto" style={{ backgroundColor: "#0b0d0e" }}>
          {/* ── 1. CONTROL ROOM MAIN TAB ── */}
          {activeTab === "control-room" && (
            <div className="space-y-6">
              {/* Digital Twin Operational Summary */}
              <DigitalTwinSummary />

              {/* Nightly Command Brief */}
              <NightlyCommandBrief />

              {/* Media Player + Live Intercom Row */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Embedded Video Media Player */}
                <div className="lg:col-span-2">
                  <EmbeddedMediaPlayer
                    mediaUrl={nowPlaying?.source_url || "https://www.youtube.com/watch?v=dQw4w9WgXcQ"}
                    trackTitle={nowPlaying?.track_title || "Pepas — Live Stage Edit"}
                    artist={nowPlaying?.artist || "Farruko"}
                    onOpenExternal={() => {
                      if (nowPlaying?.source_url) window.open(nowPlaying.source_url, "_blank");
                    }}
                    onMarkPlayed={async () => {
                      await NowPlayingSessionsRepository.promoteNextSongAtomic(supabase, venueId, organizationId);
                      const np = await NowPlayingSessionsRepository.getCurrent(supabase, venueId);
                      setNowPlaying(np);
                    }}
                  />
                </div>

                {/* Live Intercom & Alert Feeds */}
                <div className="lg:col-span-1">
                  <LiveCommunications venueId={venueId} organizationId={organizationId} supabase={supabase} />
                </div>
              </div>

              {/* Multi-Screen Quick Controller */}
              <MultiScreenControl
                venueId={venueId}
                organizationId={organizationId}
                supabase={supabase}
                onLaunchTVMode={handleLaunchTVMode}
              />

              {/* Song Requests Moderation Queue */}
              <SongRequestQueue
                venueId={venueId}
                organizationId={organizationId}
                supabase={supabase}
                onSelectTrackForPlayer={handleSelectTrackForPlayer}
              />
            </div>
          )}

          {/* ── 2. SONG REQUESTS TAB ── */}
          {activeTab === "song-queue" && (
            <SongRequestQueue
              venueId={venueId}
              organizationId={organizationId}
              supabase={supabase}
              onSelectTrackForPlayer={handleSelectTrackForPlayer}
            />
          )}

          {/* ── 3. DJ CONSOLE TAB ── */}
          {activeTab === "dj-board" && (
            <DJBoard venueId={venueId} organizationId={organizationId} supabase={supabase} venueSlug={venueSlug} />
          )}

          {/* ── 4. CHAMPAGNE TEAM TAB ── */}
          {activeTab === "champagne-team" && (
            <ChampagneTeamView venueId={venueId} organizationId={organizationId} supabase={supabase} venueSlug={venueSlug} />
          )}

          {/* ── 5. VENUE SCREENS TAB ── */}
          {activeTab === "multi-screen" && (
            <MultiScreenControl
              venueId={venueId}
              organizationId={organizationId}
              supabase={supabase}
              onLaunchTVMode={handleLaunchTVMode}
            />
          )}

          {/* ── 6. TIMELINE TAB ── */}
          {activeTab === "timeline" && (
            <ShowTimeline venueId={venueId} supabase={supabase} />
          )}

          {/* ── 7. HISTORY TAB ── */}
          {activeTab === "history" && (
            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-gray-300 uppercase tracking-wider mb-4">Completed Shows & Audit Logs</h3>
              <div className="bg-[#121417] border border-[#ffffff0d] rounded-xl p-6 text-center text-xs text-gray-500">
                Completed show history logged in real time.
              </div>
            </div>
          )}

          {/* ── 8. ANALYTICS TAB ── */}
          {activeTab === "analytics" && (
            <ShowAnalytics venueId={venueId} organizationId={organizationId} supabase={supabase} venueSlug={venueSlug} />
          )}
        </div>
      </PageWrapper>

      <ShowRequestModal open={showModal} onClose={() => setShowModal(false)} onSave={handleCreateShow} loading={modalLoading} />
      <AddSongRequestModal open={showAddSongModal} onClose={() => setShowAddSongModal(false)} onSubmit={handleAddSongRequest} />
    </section>
  );
}