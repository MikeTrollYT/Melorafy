"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  getPlaybackProgress,
  nowPlayingStore,
  type Track,
} from "./now-playing";
import { findActiveLyricIndex, type LyricLine } from "./lyrics";

type LyricsState = {
  trackId: string | null;
  status: "idle" | "loading" | "ready" | "empty" | "error";
  lines: LyricLine[];
};

const EMPTY_STATE: LyricsState = {
  trackId: null,
  status: "idle",
  lines: [],
};

function isTrack(track: Track | "idle"): track is Track {
  return track !== "idle";
}

function trackKey(track: Track) {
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

async function requestLyrics(track: Track): Promise<LyricsState> {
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
      return { trackId: trackKey(track), status: "empty", lines: [] };
    }

    const lines =
      "lyrics" in value && Array.isArray(value.lyrics)
        ? value.lyrics.filter(isLyricLine)
        : [];
    return {
      trackId: trackKey(track),
      status: lines.length > 0 ? "ready" : "empty",
      lines,
    };
  } catch {
    return { trackId: trackKey(track), status: "error", lines: [] };
  }
}

export default function LyricsDrawer() {
  const snapshot = useSyncExternalStore(
    nowPlayingStore.subscribe,
    nowPlayingStore.getSnapshot,
    nowPlayingStore.getServerSnapshot,
  );
  const track = snapshot.track;
  const playingTrack = isTrack(track) && track.isPlaying === true ? track : null;
  const lyricsTrackId = playingTrack ? trackKey(playingTrack) : null;
  const trackRef = useRef<Track | null>(playingTrack);
  trackRef.current = playingTrack;
  const requestRef = useRef<{
    trackId: string;
    promise: Promise<LyricsState>;
  } | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const activeLineRef = useRef<HTMLParagraphElement>(null);
  const [hasOpened, setHasOpened] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [lyrics, setLyrics] = useState<LyricsState>(EMPTY_STATE);
  const [clock, setClock] = useState(0);

  useEffect(() => {
    if (!hasOpened || !lyricsTrackId) {
      if (!lyricsTrackId) requestRef.current = null;
      setLyrics(EMPTY_STATE);
      return;
    }

    const currentTrack = trackRef.current;
    if (!currentTrack) return;

    let active = true;
    let pending = requestRef.current;
    if (!pending || pending.trackId !== lyricsTrackId) {
      pending = {
        trackId: lyricsTrackId,
        promise: requestLyrics(currentTrack),
      };
      requestRef.current = pending;
    }
    setLyrics({ trackId: lyricsTrackId, status: "loading", lines: [] });
    void pending.promise.then((result) => {
      if (active && trackRef.current && trackKey(trackRef.current) === result.trackId) {
        setLyrics(result);
      }
    });

    return () => {
      active = false;
    };
  }, [hasOpened, lyricsTrackId]);

  useEffect(() => {
    if (!isOpen || !lyricsTrackId) return;
    setClock(Date.now());
    const timer = window.setInterval(() => setClock(Date.now()), 250);
    return () => window.clearInterval(timer);
  }, [isOpen, lyricsTrackId]);

  useEffect(() => {
    if (!isOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [isOpen]);

  const activeLyrics = lyrics.trackId === lyricsTrackId ? lyrics : EMPTY_STATE;
  const progress =
    playingTrack && clock > 0
      ? getPlaybackProgress(playingTrack, snapshot.seen, clock)
      : null;
  const activeIndex =
    activeLyrics.status === "ready" && progress?.reliable
      ? findActiveLyricIndex(activeLyrics.lines, progress.elapsedMs)
      : -1;

  useEffect(() => {
    if (!isOpen || activeIndex < 0 || !scrollRef.current || !activeLineRef.current) {
      return;
    }
    const container = scrollRef.current;
    const line = activeLineRef.current;
    const top = line.offsetTop - (container.clientHeight - line.clientHeight) / 2;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    container.scrollTo({ top, behavior: reducedMotion ? "instant" : "smooth" });
  }, [activeIndex, activeLyrics.lines, isOpen]);

  const openLyrics = () => {
    setHasOpened(true);
    setIsOpen(true);
  };

  return (
    <>
      <button
        type="button"
        className="style-toggle lyrics-toggle"
        aria-expanded={isOpen}
        aria-controls="lyrics-drawer"
        disabled={!playingTrack}
        onClick={() => (isOpen ? setIsOpen(false) : openLyrics())}
      >
        <span aria-hidden="true">♫</span>
        <span>Letras</span>
      </button>
      {isOpen && (
        <button
          type="button"
          className="lyrics-backdrop"
          aria-label="Cerrar panel de letras"
          onClick={() => setIsOpen(false)}
        />
      )}
      <aside
        id="lyrics-drawer"
        className={`lyrics-drawer${isOpen ? " is-open" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label="Letras de la canción"
        aria-hidden={!isOpen}
      >
        <header className="lyrics-header">
          <div className="lyrics-heading">
            <span className="lyrics-eyebrow">LETRAS SINCRONIZADAS</span>
            <strong>{playingTrack?.title ?? "Sin reproducción"}</strong>
            {playingTrack && <span>{playingTrack.artist}</span>}
          </div>
          <button
            type="button"
            className="lyrics-close"
            aria-label="Cerrar letras"
            onClick={() => setIsOpen(false)}
            tabIndex={isOpen ? 0 : -1}
          >
            ×
          </button>
        </header>
        <div className="lyrics-scroll" ref={scrollRef} aria-live="polite">
          {activeLyrics.status === "loading" && (
            <p className="lyrics-message">Buscando letras…</p>
          )}
          {activeLyrics.status === "empty" && (
            <p className="lyrics-message">
              No hay letras sincronizadas disponibles para esta canción.
            </p>
          )}
          {activeLyrics.status === "error" && (
            <p className="lyrics-message" role="alert">
              No se pudieron cargar las letras. Se volverán a intentar con la siguiente canción.
            </p>
          )}
          {activeLyrics.status === "ready" &&
            activeLyrics.lines.map((line, index) => (
              <p
                key={`${line.timeMs}-${index}`}
                ref={index === activeIndex ? activeLineRef : null}
                className={`lyrics-line${index === activeIndex ? " is-active" : ""}`}
                aria-current={index === activeIndex ? "true" : undefined}
              >
                {line.text}
              </p>
            ))}
          {activeLyrics.status === "idle" && (
            <p className="lyrics-message">Esperando una canción…</p>
          )}
        </div>
      </aside>
    </>
  );
}
