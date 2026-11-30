import type { Track } from "./now-playing";
import type { LyricLine } from "./lyrics";

export type LyricsState = {
  trackId: string | null;
  status: "idle" | "loading" | "ready" | "empty" | "error";
  lines: LyricLine[];
};

export const EMPTY_LYRICS_STATE: LyricsState = {
  trackId: null,
  status: "idle",
  lines: [],
};

export function trackKey(track: Track) {
  return track.trackId ?? `${track.artist}|${track.title}`;
}

function isLyricLine(value: unknown): value is LyricLine {
  return (
    typeof value === "object" &&
    value !== null &&
    "timeMs" in value &&
    typeof value.timeMs === "number" &&
    Number.isFinite(value.timeMs) &&
    "text" in value &&
    typeof value.text === "string"
  );
}

export async function requestLyrics(track: Track): Promise<LyricsState> {
  const trackId = trackKey(track);
  const params = new URLSearchParams({
    track_name: track.title ?? "",
    artist_name: track.artist ?? "",
    album_name: track.album ?? "",
  });
  if (track.durationMs && track.durationMs > 0) {
    params.set("duration", String(Math.round(track.durationMs / 1000)));
  }

  try {
    const response = await fetch(`/api/lyrics?${params.toString()}`, {
      cache: "no-store",
    });
    const value: unknown = await response.json();
    if (!response.ok || typeof value !== "object" || value === null) {
      throw new Error("No se pudieron obtener las letras");
    }

    if ("empty" in value && value.empty === true) {
      return { trackId, status: "empty", lines: [] };
    }

    const lines =
      "lyrics" in value && Array.isArray(value.lyrics)
        ? value.lyrics.filter(isLyricLine)
        : [];
    return {
      trackId,
      status: lines.length > 0 ? "ready" : "empty",
      lines,
    };
  } catch {
    return { trackId, status: "error", lines: [] };
  }
}
