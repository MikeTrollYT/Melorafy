import { GET as getNowPlaying } from "../now-playing/route";
import { GET as getLyrics } from "../lyrics/route";

export const dynamic = "force-dynamic";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Cache-Control": "public, s-maxage=3, max-age=0, must-revalidate",
};

function jsonResponse(body: unknown, status = 200) {
  return Response.json(body, { status, headers: corsHeaders });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export async function OPTIONS() {
  return new Response(null, { headers: corsHeaders });
}

export async function GET() {
  try {
    const nowPlayingResponse = await getNowPlaying();
    const track: unknown = await nowPlayingResponse.json();
    if (!nowPlayingResponse.ok) {
      return jsonResponse(track, nowPlayingResponse.status);
    }

    if (!isRecord(track)) {
      return jsonResponse(
        { error: "La API de reproducción devolvió datos no válidos" },
        502,
      );
    }

    if (track.empty === true || track.isPlaying !== true) {
      return jsonResponse({
        empty: true,
        reason: "No hay ninguna canción reproduciéndose",
        from: track.from,
      });
    }

    if (
      typeof track.title !== "string" ||
      typeof track.artist !== "string" ||
      !track.title ||
      !track.artist
    ) {
      return jsonResponse(
        { error: "La API de reproducción devolvió datos incompletos" },
        502,
      );
    }

    const params = new URLSearchParams({
      track_name: track.title,
      artist_name: track.artist,
      album_name: typeof track.album === "string" ? track.album : "",
    });
    if (
      typeof track.durationMs === "number" &&
      Number.isFinite(track.durationMs) &&
      track.durationMs > 0
    ) {
      params.set("duration", String(Math.round(track.durationMs / 1000)));
    }

    const lyricsResponse = await getLyrics(
      new Request(`https://melorafy.internal/api/lyrics?${params.toString()}`),
    );
    const lyrics: unknown = await lyricsResponse.json();

    return jsonResponse(
      {
        trackId: track.trackId,
        title: track.title,
        artist: track.artist,
        album: typeof track.album === "string" ? track.album : "",
        durationMs: track.durationMs ?? null,
        startedAt: track.startedAt ?? null,
        from: track.from,
        ...(isRecord(lyrics) ? lyrics : { empty: true }),
      },
      lyricsResponse.status,
    );
  } catch {
    return jsonResponse(
      { error: "No se pudieron obtener las letras de la canción actual" },
      502,
    );
  }
}
