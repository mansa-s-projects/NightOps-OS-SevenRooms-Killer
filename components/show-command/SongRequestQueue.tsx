"use client";

import { useState, useEffect, useCallback } from "react";
import {
  SongRequestsRepository,
  NowPlayingSessionsRepository,
  type SongRequestRow,
} from "@/lib/repositories/show-command-repository";
import { parseMediaUrl } from "@/lib/utils/media-embed";

interface SongRequestQueueProps {
  venueId: string;
  organizationId: string;
  supabase: any;
  onSelectTrackForPlayer?: (song: SongRequestRow) => void;
}

export function SongRequestQueue({
  venueId,
  organizationId,
  supabase,
  onSelectTrackForPlayer,
}: SongRequestQueueProps) {
  const [requests, setRequests] = useState<SongRequestRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const loadRequests = useCallback(async () => {
    if (!organizationId) return;
    setLoading(true);
    try {
      const data = await SongRequestsRepository.list(supabase, {
        organizationId,
        venueId,
      });
      setRequests(data || []);
    } catch (err) {
      setErrorMsg("Failed to load guest song requests");
    } finally {
      setLoading(false);
    }
  }, [organizationId, venueId, supabase]);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  const handleUpdateStatus = async (id: string, status: string) => {
    try {
      await SongRequestsRepository.updateStatus(supabase, id, organizationId, status);
      await loadRequests();
    } catch (err: any) {
      setErrorMsg(err?.message || "Failed to update status");
    }
  };

  const handleSendToNowPlaying = async (song: SongRequestRow) => {
    try {
      await NowPlayingSessionsRepository.start(supabase, {
        organization_id: organizationId,
        venue_id: venueId,
        track_title: song.song_title,
        artist: song.artist,
        source_url: song.source_url || null,
        source_platform: "youtube",
      });
      await SongRequestsRepository.updateStatus(supabase, song.id, organizationId, "playing");
      if (onSelectTrackForPlayer) onSelectTrackForPlayer(song);
      await loadRequests();
    } catch (err: any) {
      setErrorMsg(err?.message || "Failed to send to now playing");
    }
  };

  const submittedList = requests.filter((r) => r.status === "submitted" || r.status === "under_review");
  const approvedList = requests.filter((r) => r.status === "approved" || r.status === "queued" || r.status === "sent_to_dj");
  const playingList = requests.filter((r) => r.status === "playing");

  return (
    <div className="space-y-6">
      {errorMsg && (
        <div className="p-3 bg-red-500/10 border border-red-500/30 rounded text-xs text-red-400">
          {errorMsg}
        </div>
      )}

      {/* Moderation Pending List */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h4 className="text-xs font-bold text-gray-300 uppercase tracking-wider">
            Pending Moderation Queue ({submittedList.length})
          </h4>
          <button
            onClick={loadRequests}
            className="text-[11px] text-[#d8aa55] hover:underline font-mono"
          >
            ↻ Refresh Queue
          </button>
        </div>

        {submittedList.length === 0 ? (
          <div className="bg-[#121417] border border-[#ffffff0d] rounded-xl p-6 text-center text-xs text-gray-500">
            No guest song requests pending moderation.
          </div>
        ) : (
          <div className="space-y-2">
            {submittedList.map((song) => (
              <SongRequestCard
                key={song.id}
                song={song}
                onApprove={() => handleUpdateStatus(song.id, "approved")}
                onReject={() => handleUpdateStatus(song.id, "rejected")}
                onPlayNow={() => handleSendToNowPlaying(song)}
              />
            ))}
          </div>
        )}
      </div>

      {/* Approved / Active DJ Queue */}
      <div>
        <h4 className="text-xs font-bold text-gray-300 uppercase tracking-wider mb-3">
          Approved Live DJ Queue ({approvedList.length + playingList.length})
        </h4>

        {approvedList.length === 0 && playingList.length === 0 ? (
          <div className="bg-[#121417] border border-[#ffffff0d] rounded-xl p-6 text-center text-xs text-gray-500">
            No approved songs in live queue.
          </div>
        ) : (
          <div className="space-y-2">
            {playingList.map((song) => (
              <SongRequestCard
                key={song.id}
                song={song}
                isPlaying
                onMarkPlayed={() => handleUpdateStatus(song.id, "played")}
              />
            ))}
            {approvedList.map((song) => (
              <SongRequestCard
                key={song.id}
                song={song}
                onPlayNow={() => handleSendToNowPlaying(song)}
                onMarkPlayed={() => handleUpdateStatus(song.id, "played")}
                onReject={() => handleUpdateStatus(song.id, "rejected")}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function SongRequestCard({
  song,
  isPlaying,
  onApprove,
  onReject,
  onPlayNow,
  onMarkPlayed,
}: {
  song: SongRequestRow;
  isPlaying?: boolean;
  onApprove?: () => void;
  onReject?: () => void;
  onPlayNow?: () => void;
  onMarkPlayed?: () => void;
}) {
  const media = parseMediaUrl(song.source_url || "");

  return (
    <div
      className={`p-4 rounded-xl border flex items-center justify-between gap-4 transition-all ${
        isPlaying
          ? "bg-[#d8aa55]/15 border-[#d8aa55] shadow-[0_0_20px_rgba(216,170,85,0.2)]"
          : "bg-[#141618] border-[#ffffff0d] hover:border-gray-700"
      }`}
    >
      <div className="flex items-center gap-3 min-w-0 flex-1">
        {/* Thumbnail / Media icon */}
        <div className="w-12 h-12 rounded-lg bg-black border border-[#ffffff10] flex-shrink-0 overflow-hidden flex items-center justify-center text-lg text-[#d8aa55]">
          {media.thumbnailUrl ? (
            <img src={media.thumbnailUrl} alt={song.song_title} className="w-full h-full object-cover" />
          ) : (
            "🎵"
          )}
        </div>

        {/* Request Details */}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="text-sm font-bold text-white truncate">{song.song_title}</span>
            {isPlaying && (
              <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-[#d8aa55] text-black uppercase animate-pulse">
                NOW PLAYING
              </span>
            )}
            {song.celebration_type !== "none" && (
              <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-purple-500/20 text-purple-400 border border-purple-500/30 uppercase">
                {song.celebration_type}
              </span>
            )}
          </div>
          <div className="text-xs text-[#d8aa55] truncate">{song.artist}</div>

          <div className="flex items-center gap-3 mt-1 text-[11px] text-gray-400 font-mono">
            <span>GUEST: {song.guest_name}</span>
            {song.table_number && <span>TABLE: {song.table_number}</span>}
          </div>

          {song.dedication_message && (
            <p className="text-[11px] text-gray-300 italic mt-1 truncate">"{song.dedication_message}"</p>
          )}
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex items-center gap-1.5 shrink-0">
        {onApprove && (
          <button
            onClick={onApprove}
            className="px-2.5 py-1.5 rounded text-xs bg-[#57c98a]/20 border border-[#57c98a]/30 text-[#57c98a] font-semibold hover:bg-[#57c98a]/30 transition-colors"
          >
            ✓ Approve
          </button>
        )}
        {onPlayNow && (
          <button
            onClick={onPlayNow}
            className="px-2.5 py-1.5 rounded text-xs bg-[#d8aa55]/20 border border-[#d8aa55]/30 text-[#d8aa55] font-semibold hover:bg-[#d8aa55]/30 transition-colors"
          >
            ▶ Play Now
          </button>
        )}
        {onMarkPlayed && (
          <button
            onClick={onMarkPlayed}
            className="px-2.5 py-1.5 rounded text-xs bg-[#222] border border-[#333] text-gray-300 hover:text-white transition-colors"
          >
            Done
          </button>
        )}
        {onReject && (
          <button
            onClick={onReject}
            className="px-2 py-1.5 rounded text-xs bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/20 transition-colors"
          >
            ✕
          </button>
        )}
      </div>
    </div>
  );
}
