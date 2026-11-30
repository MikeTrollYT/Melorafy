import { NextResponse } from "next/server";
import { parseSyncedLyrics } from "../../lyrics";

export const dynamic = "force-dynamic";

const LRCLIB_BASE_URL = "https://lrclib.net/api";
const UPSTREAM_TIMEOUT_MS = 5000;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function getParsedLyrics(value: unknown) {
  if (!isRecord(value) || typeof value.syncedLyrics !== "string") return [];
  return parseSyncedLyrics(value.syncedLyrics);
}

async function fetchLyrics(url: URL) {
  return fetch(url, {
    cache: "no-store",
    signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
  });
}

function lyricsResponse(lyrics: ReturnType<typeof parseSyncedLyrics>) {
  return NextResponse.json(
    lyrics.length > 0 ? { lyrics } : { empty: true },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const trackName = requestUrl.searchParams.get("track_name")?.trim() ?? "";
  const artistName = requestUrl.searchParams.get("artist_name")?.trim() ?? "";
  const albumName = requestUrl.searchParams.get("album_name")?.trim() ?? "";
  const duration = Number(requestUrl.searchParams.get("duration"));

  if (
    !trackName ||
    !artistName ||
    trackName.length > 300 ||
    artistName.length > 300 ||
    albumName.length > 300
  ) {
    return NextResponse.json(
      { error: "Faltan datos válidos de la canción" },
      { status: 400 },
    );
  }

  try {
    if (Number.isFinite(duration) && duration > 0) {
      const getParams = new URLSearchParams({
        track_name: trackName,
        artist_name: artistName,
        album_name: albumName,
        duration: String(Math.round(duration)),
      });
      const getResponse = await fetchLyrics(
        new URL(`${LRCLIB_BASE_URL}/get?${getParams.toString()}`),
      );

      if (getResponse.status !== 404) {
        if (!getResponse.ok) throw new Error("LRCLIB no pudo atender la consulta");
        const lyrics = getParsedLyrics(await getResponse.json().catch(() => null));
        if (lyrics.length > 0) return lyricsResponse(lyrics);
      }
    }

    const searchParams = new URLSearchParams({
      track_name: trackName,
      artist_name: artistName,
    });
    const searchResponse = await fetchLyrics(
      new URL(`${LRCLIB_BASE_URL}/search?${searchParams.toString()}`),
    );
    if (!searchResponse.ok) throw new Error("LRCLIB no pudo atender la búsqueda");

    const results: unknown = await searchResponse.json();
    if (!Array.isArray(results)) {
      throw new Error("LRCLIB devolvió una respuesta no válida");
    }

    const resultWithLyrics = results.find(
      (result) =>
        isRecord(result) &&
        typeof result.syncedLyrics === "string" &&
        result.syncedLyrics.trim().length > 0,
    );
    return lyricsResponse(getParsedLyrics(resultWithLyrics));
  } catch {
    return NextResponse.json(
      { error: "No se pudieron obtener las letras" },
      { status: 502, headers: { "Cache-Control": "no-store" } },
    );
  }
}
