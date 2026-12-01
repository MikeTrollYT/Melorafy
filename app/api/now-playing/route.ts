export const dynamic = "force-dynamic";

const LASTFM_PLACEHOLDER = "2a96cbd8b46e442fc41c2b86b821562f";
const LANYARD_TIMEOUT_MS = 2000;
const UPSTREAM_TIMEOUT_MS = 5000;

type TrackResponse = {
  trackId?: string;
  isPlaying: boolean;
  title: string;
  artist: string;
  album: string;
  cover: string | null;
  durationMs: number | null;
  startedAt: number | null;
  from: "Lanyard" | "Last.fm";
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// iTunes (gratis, sin clave): portada en buena calidad y duración de la canción.
async function itunes(artist: string, title: string) {
  try {
    const term = encodeURIComponent(`${artist} ${title}`);
    const res = await fetch(
      `https://itunes.apple.com/search?term=${term}&entity=song&limit=1`,
      {
        next: { revalidate: 86400 },
        signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
      },
    );
    const data: unknown = await res.json();
    const results = isRecord(data) && Array.isArray(data.results) ? data.results : [];
    const result = results[0];
    return {
      cover:
        (isRecord(result) && typeof result.artworkUrl100 === "string"
          ? result.artworkUrl100.replace("100x100", "600x600")
          : null) ??
        null,
      durationMs:
        isRecord(result) &&
        typeof result.trackTimeMillis === "number" &&
        Number.isFinite(result.trackTimeMillis)
          ? result.trackTimeMillis
          : null,
    };
  } catch {
    return { cover: null, durationMs: null };
  }
}

async function getLanyardTrack(userId: string): Promise<TrackResponse | null> {
  const response = await fetch(
    `https://api.lanyard.rest/v1/users/${encodeURIComponent(userId)}`,
    {
      cache: "no-store",
      signal: AbortSignal.timeout(LANYARD_TIMEOUT_MS),
    },
  );
  const payload: unknown = await response.json().catch(() => null);

  if (!response.ok || !isRecord(payload) || payload.success !== true) {
    throw new Error("Lanyard no pudo atender la solicitud");
  }

  const data = payload.data;
  if (!isRecord(data) || typeof data.listening_to_spotify !== "boolean") {
    throw new Error("Lanyard devolvió una respuesta no válida");
  }
  if (!data.listening_to_spotify) return null;

  const spotify = data.spotify;
  if (
    !isRecord(spotify) ||
    typeof spotify.song !== "string" ||
    !spotify.song ||
    typeof spotify.artist !== "string" ||
    !spotify.artist
  ) {
    throw new Error("Lanyard devolvió una canción no válida");
  }

  const timestamps = isRecord(spotify.timestamps) ? spotify.timestamps : null;
  const start = timestamps?.start;
  const end = timestamps?.end;
  const startedAt = typeof start === "number" && Number.isFinite(start) ? start : null;
  const durationMs =
    startedAt !== null &&
    typeof end === "number" &&
    Number.isFinite(end) &&
    end > startedAt
      ? end - startedAt
      : null;

  return {
    trackId:
      typeof spotify.track_id === "string" && spotify.track_id
        ? `spotify:${spotify.track_id}`
        : `spotify:${spotify.song}|${spotify.artist}`,
    isPlaying: true,
    title: spotify.song,
    artist: spotify.artist,
    album: typeof spotify.album === "string" ? spotify.album : "",
    cover:
      typeof spotify.album_art_url === "string" ? spotify.album_art_url : null,
    durationMs,
    startedAt,
    from: "Lanyard",
  };
}

async function getLastFmTrack(
  apiKey: string,
  user: string,
): Promise<
  TrackResponse | { empty: true; reason: string; from: "Last.fm" }
> {
  const url =
    `https://ws.audioscrobbler.com/2.0/?method=user.getrecenttracks` +
    `&user=${encodeURIComponent(user)}&api_key=${encodeURIComponent(apiKey)}&format=json&limit=2`;

  const response = await fetch(url, {
    cache: "no-store",
    signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
  });
  const data: unknown = await response.json().catch(() => null);

  if (!response.ok || !isRecord(data) || data.error) {
    throw new Error("Last.fm no pudo atender la solicitud");
  }

  const recentTracks = isRecord(data.recenttracks) ? data.recenttracks : null;
  const tracks = recentTracks?.track;
  const track = Array.isArray(tracks) ? tracks[0] : null;
  if (!isRecord(track)) {
    return {
      empty: true,
      reason: "Tu perfil de Last.fm no tiene canciones todavía",
      from: "Last.fm",
    };
  }

  const artistInfo = isRecord(track.artist) ? track.artist["#text"] : "";
  const artist = typeof artistInfo === "string" ? artistInfo : "";
  const title = typeof track.name === "string" ? track.name : "";
  if (!title) {
    throw new Error("Last.fm devolvió una respuesta no válida");
  }

  const attributes = isRecord(track["@attr"]) ? track["@attr"] : null;
  const isPlaying = attributes?.nowplaying === "true";
  const info = await itunes(artist, title);
  const albumInfo = isRecord(track.album) ? track.album["#text"] : "";

  const images = Array.isArray(track.image) ? track.image : [];
  const extraLargeImage = images.find(
    (image) => isRecord(image) && image.size === "extralarge",
  );
  let cover: string | null =
    isRecord(extraLargeImage) &&
    typeof extraLargeImage["#text"] === "string" &&
    extraLargeImage["#text"]
      ? extraLargeImage["#text"]
      : null;
  if (!cover || cover.includes(LASTFM_PLACEHOLDER)) cover = info.cover;

  // Last.fm no indica en qué segundo va la canción. Lo estimamos con la hora
  // en que empezó la canción anterior + su duración. Es aproximado.
  let startedAt: number | null = null;
  const previousTrack = Array.isArray(tracks) ? tracks[1] : null;
  const previousDate =
    isRecord(previousTrack) && isRecord(previousTrack.date)
      ? previousTrack.date
      : null;
  const previousTimestamp = Number(previousDate?.uts);
  if (
    isPlaying &&
    info.durationMs &&
    isRecord(previousTrack) &&
    Number.isFinite(previousTimestamp) &&
    previousTimestamp > 0
  ) {
    const previousArtistInfo = isRecord(previousTrack.artist)
      ? previousTrack.artist["#text"]
      : "";
    const previousInfo = await itunes(
      typeof previousArtistInfo === "string" ? previousArtistInfo : "",
      typeof previousTrack.name === "string" ? previousTrack.name : "",
    );
    if (previousInfo.durationMs) {
      const estimate = previousTimestamp * 1000 + previousInfo.durationMs;
      const elapsed = Date.now() - estimate;
      if (elapsed >= 0 && elapsed <= info.durationMs) startedAt = estimate;
    }
  }

  return {
    trackId:
      typeof track.mbid === "string" && track.mbid
        ? `lastfm:${track.mbid}`
        : `lastfm:${artist}|${title}`,
    isPlaying,
    title,
    artist,
    album: typeof albumInfo === "string" ? albumInfo : "",
    cover,
    durationMs: info.durationMs,
    startedAt,
    from: "Last.fm",
  };
}

export async function GET() {
  const { LANYARD_USER_ID, LASTFM_API_KEY, LASTFM_USER } = process.env;
  const lanyardEnabled = Boolean(LANYARD_USER_ID);
  const lastFmEnabled = Boolean(LASTFM_API_KEY && LASTFM_USER);

  if (!lanyardEnabled && !lastFmEnabled) {
    return Response.json(
      { error: "Configura LANYARD_USER_ID o LASTFM_API_KEY y LASTFM_USER" },
      { status: 500 },
    );
  }

  if (LANYARD_USER_ID && !/^\d{17,20}$/.test(LANYARD_USER_ID)) {
    return Response.json(
      {
        error: "LANYARD_USER_ID debe ser un ID de Discord válido",
        from: "Lanyard",
      },
      { status: 500 },
    );
  }

  let lanyardIdle = false;
  if (LANYARD_USER_ID) {
    try {
      const track = await getLanyardTrack(LANYARD_USER_ID);
      if (track) return Response.json(track, { headers: playbackHeaders });
      lanyardIdle = true;
    } catch {
      if (!lastFmEnabled) {
        return Response.json(
          { error: "No se pudo conectar con Lanyard", from: "Lanyard" },
          { status: 502 },
        );
      }
    }
  }

  if (LASTFM_API_KEY && LASTFM_USER) {
    try {
      const track = await getLastFmTrack(LASTFM_API_KEY, LASTFM_USER);
      return Response.json(track, { headers: playbackHeaders });
    } catch {
      if (!lanyardIdle) {
        return Response.json(
          { error: "No se pudo obtener la reproducción de Last.fm", from: "Last.fm" },
          { status: 502 },
        );
      }
    }
  }

  return Response.json(
    {
      empty: true,
      reason: "No hay ninguna canción de Spotify reproduciéndose",
      from: "Lanyard",
    },
    { headers: playbackHeaders },
  );
}

const playbackHeaders = {
  "Cache-Control": "public, s-maxage=3, max-age=0, must-revalidate",
};
