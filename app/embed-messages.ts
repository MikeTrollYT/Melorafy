import type { LyricLine } from "./lyrics";

export type EmbedTrack = {
  id: string;
  title: string;
  artists: string[];
  album?: string;
  durationMs?: number | null;
  progressMs?: number | null;
  sentAt: number;
  playing: boolean;
  lyrics: LyricLine[];
};

export type LyricsTrackMessage = {
  type: "lyrics:track";
  track: EmbedTrack | null;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isLyricLine(value: unknown): value is LyricLine {
  return (
    isRecord(value) &&
    typeof value.timeMs === "number" &&
    Number.isFinite(value.timeMs) &&
    value.timeMs >= 0 &&
    typeof value.text === "string" &&
    value.text.length <= 2000
  );
}

function isEmbedTrack(value: unknown): value is EmbedTrack {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === "string" &&
    value.id.length > 0 &&
    value.id.length <= 300 &&
    typeof value.title === "string" &&
    value.title.length > 0 &&
    value.title.length <= 300 &&
    Array.isArray(value.artists) &&
    value.artists.length <= 10 &&
    value.artists.every(
      (artist) => typeof artist === "string" && artist.length <= 300,
    ) &&
    (value.album === undefined ||
      (typeof value.album === "string" && value.album.length <= 300)) &&
    (value.durationMs === undefined ||
      value.durationMs === null ||
      (typeof value.durationMs === "number" &&
        Number.isFinite(value.durationMs) &&
        value.durationMs >= 0)) &&
    (value.progressMs === undefined ||
      value.progressMs === null ||
      (typeof value.progressMs === "number" &&
        Number.isFinite(value.progressMs) &&
        value.progressMs >= 0)) &&
    typeof value.sentAt === "number" &&
    Number.isFinite(value.sentAt) &&
    typeof value.playing === "boolean" &&
    Array.isArray(value.lyrics) &&
    value.lyrics.length <= 1000 &&
    value.lyrics.every(isLyricLine)
  );
}

export function parseLyricsTrackMessage(
  value: unknown,
): LyricsTrackMessage | null {
  if (!isRecord(value) || value.type !== "lyrics:track") return null;
  if (value.track === null) return { type: "lyrics:track", track: null };
  if (!isEmbedTrack(value.track)) return null;
  return { type: "lyrics:track", track: value.track };
}
