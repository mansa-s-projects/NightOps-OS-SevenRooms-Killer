"use client";

import { useState, useMemo } from "react";
import { parseMediaUrl } from "@/lib/utils/media-embed";

interface EmbeddedMediaPlayerProps {
  mediaUrl?: string | null;
  trackTitle?: string;
  artist?: string;
  onOpenExternal?: () => void;
  onReplaceMedia?: () => void;
  onMarkPlayed?: () => void;
}

export function EmbeddedMediaPlayer({
  mediaUrl,
  trackTitle = "Selected Entertainment Track",
  artist = "Live DJ Queue",
  onOpenExternal,
  onReplaceMedia,
  onMarkPlayed,
}: EmbeddedMediaPlayerProps) {
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [copied, setCopied] = useState(false);

  const media = useMemo(() => parseMediaUrl(mediaUrl || ""), [mediaUrl]);

  const handleCopy = () => {
    if (mediaUrl) {
      navigator.clipboard.writeText(mediaUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="bg-[#121417] border border-[#d8aa55]/20 rounded-xl overflow-hidden shadow-2xl flex flex-col">
      {/* Header Bar */}
      <div className="px-4 py-2.5 bg-[#0b0d0e] border-b border-[#ffffff0d] flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#d8aa55] animate-pulse" />
          <span className="text-xs font-semibold text-[#d8aa55] uppercase tracking-wider">
            Live Control Room Media Deck
          </span>
        </div>
        <div className="flex items-center gap-2 text-[10px] text-gray-400 font-mono">
          <span>PLATFORM: {media.platform.toUpperCase()}</span>
          {media.videoId && <span>ID: {media.videoId}</span>}
        </div>
      </div>

      {/* Screen Container */}
      <div className="relative aspect-video bg-black w-full overflow-hidden flex items-center justify-center">
        {mediaUrl && media.isEmbeddable && media.embedUrl ? (
          media.platform === "youtube" || media.platform === "vimeo" ? (
            <iframe
              src={media.embedUrl}
              title={trackTitle}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              className="w-full h-full border-0"
            />
          ) : (
            <video
              src={media.embedUrl}
              controls
              autoPlay
              muted={isMuted}
              className="w-full h-full object-contain"
            />
          )
        ) : (
          /* Non-embeddable or empty fallback */
          <div className="p-8 flex flex-col items-center justify-center text-center gap-3">
            <div className="w-16 h-16 rounded-full bg-[#d8aa55]/10 border border-[#d8aa55]/30 flex items-center justify-center text-2xl text-[#d8aa55]">
              🎬
            </div>
            <div>
              <h4 className="text-sm font-semibold text-white">
                {mediaUrl ? "Playback Control / Embedding Unavailable" : "No Active Media Loaded"}
              </h4>
              <p className="text-xs text-gray-400 mt-1 max-w-sm">
                {mediaUrl
                  ? "This video link cannot be embedded directly due to platform restrictions. Use external actions to dispatch to DJ booth or venue screens."
                  : "Select a song or show request from the queue to load its video stream."}
              </p>
            </div>
            {mediaUrl && (
              <div className="flex items-center gap-2 mt-2">
                <a
                  href={mediaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded text-xs bg-[#d8aa55]/20 border border-[#d8aa55]/40 text-[#d8aa55] font-medium hover:bg-[#d8aa55]/30 transition-colors"
                >
                  ↗ Open External Link
                </a>
                <button
                  onClick={handleCopy}
                  className="px-3 py-1.5 rounded text-xs bg-[#222] border border-[#333] text-gray-300 hover:text-white transition-colors"
                >
                  {copied ? "✓ Copied!" : "📋 Copy Link"}
                </button>
                {onReplaceMedia && (
                  <button
                    onClick={onReplaceMedia}
                    className="px-3 py-1.5 rounded text-xs bg-[#222] border border-[#333] text-gray-300 hover:text-white transition-colors"
                  >
                    🔄 Replace Media
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Control Actions Bar */}
      <div className="p-4 bg-[#0e1012] flex items-center justify-between border-t border-[#ffffff0d]">
        <div className="min-w-0 flex-1 pr-4">
          <div className="text-sm font-bold text-white truncate">{trackTitle}</div>
          <div className="text-xs text-[#d8aa55] truncate">{artist}</div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {mediaUrl && (
            <button
              onClick={handleCopy}
              className="px-2.5 py-1.5 rounded text-xs bg-[#1a1c1e] border border-[#333] text-gray-300 hover:text-white transition-colors"
            >
              {copied ? "✓ Copied" : "Copy Link"}
            </button>
          )}
          {onOpenExternal && (
            <button
              onClick={onOpenExternal}
              className="px-2.5 py-1.5 rounded text-xs bg-[#1a1c1e] border border-[#333] text-gray-300 hover:text-white transition-colors"
            >
              ↗ Open
            </button>
          )}
          {onMarkPlayed && (
            <button
              onClick={onMarkPlayed}
              className="px-3 py-1.5 rounded text-xs bg-[#57c98a]/20 border border-[#57c98a]/30 text-[#57c98a] font-medium hover:bg-[#57c98a]/30 transition-colors"
            >
              ✓ Mark Played
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
