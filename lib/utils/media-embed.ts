// ============================================================
// Media Embed Utility — Safe Video Parser & Embed URL Generator
// Handles YouTube, YouTube Music, Vimeo, and direct video URLs.
// Enforces YouTube privacy-enhanced mode (youtube-nocookie.com).
// ============================================================

export interface ParsedMedia {
  platform: "youtube" | "vimeo" | "direct" | "unknown";
  videoId: string | null;
  embedUrl: string | null;
  thumbnailUrl: string | null;
  isEmbeddable: boolean;
  rawUrl: string;
}

/**
 * Extracts YouTube Video ID from various URL patterns:
 * - https://www.youtube.com/watch?v=VIDEO_ID
 * - https://youtu.be/VIDEO_ID
 * - https://www.youtube.com/embed/VIDEO_ID
 * - https://music.youtube.com/watch?v=VIDEO_ID
 * - https://www.youtube.com/shorts/VIDEO_ID
 */
export function extractYouTubeId(url: string): string | null {
  if (!url) return null;
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|shorts\/|watch\?v=|\&v=)([^#\&\?]*).*/;
  const match = url.match(regExp);
  return match && match[2].length === 11 ? match[2] : null;
}

/**
 * Extracts Vimeo Video ID from URL.
 */
export function extractVimeoId(url: string): string | null {
  if (!url) return null;
  const regExp = /(?:vimeo\.com\/|video\/)(\d+)/;
  const match = url.match(regExp);
  return match ? match[1] : null;
}

/**
 * Parses any input video URL and generates embed metadata.
 */
export function parseMediaUrl(url: string): ParsedMedia {
  if (!url || typeof url !== "string") {
    return { platform: "unknown", videoId: null, embedUrl: null, thumbnailUrl: null, isEmbeddable: false, rawUrl: url || "" };
  }

  const trimmed = url.trim();

  // 1. Check YouTube
  const ytId = extractYouTubeId(trimmed);
  if (ytId) {
    return {
      platform: "youtube",
      videoId: ytId,
      embedUrl: `https://www.youtube-nocookie.com/embed/${ytId}?autoplay=1&enablejsapi=1&rel=0&modestbranding=1`,
      thumbnailUrl: `https://img.youtube.com/vi/${ytId}/hqdefault.jpg`,
      isEmbeddable: true,
      rawUrl: trimmed,
    };
  }

  // 2. Check Vimeo
  const vimeoId = extractVimeoId(trimmed);
  if (vimeoId) {
    return {
      platform: "vimeo",
      videoId: vimeoId,
      embedUrl: `https://player.vimeo.com/video/${vimeoId}?autoplay=1&autopause=0`,
      thumbnailUrl: null,
      isEmbeddable: true,
      rawUrl: trimmed,
    };
  }

  // 3. Direct video format (.mp4, .webm, .mov)
  if (/\.(mp4|webm|mov)($|\?)/i.test(trimmed)) {
    return {
      platform: "direct",
      videoId: null,
      embedUrl: trimmed,
      thumbnailUrl: null,
      isEmbeddable: true,
      rawUrl: trimmed,
    };
  }

  // Non-embeddable or unknown platform
  return {
    platform: "unknown",
    videoId: null,
    embedUrl: null,
    thumbnailUrl: null,
    isEmbeddable: false,
    rawUrl: trimmed,
  };
}
