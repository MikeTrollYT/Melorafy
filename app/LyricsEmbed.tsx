"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  getPlaybackProgress,
  nowPlayingStore,
  type Track,
} from "./now-playing";
import { findActiveLyricIndex } from "./lyrics";
import {
  EMPTY_LYRICS_STATE,
  requestLyrics,
  trackKey,
  type LyricsState,
} from "./lyrics-client";
import {
  parseLyricsTrackMessage,
  type EmbedTrack,
} from "./embed-messages";

type PlaybackSource = "waiting" | "parent" | "local";

const noSubscribe = () => () => {};
const PARENT_HANDSHAKE_TIMEOUT_MS = 1500;

function toTrack(track: EmbedTrack): Track {
  return {
    trackId: track.id,
    title: track.title,
    artist: track.artists.join("; "),
    album: track.album ?? "",
    durationMs: track.durationMs ?? null,
    isPlaying: track.playing,
  };
}

export default function LyricsEmbed() {
  const [source, setSource] = useState<PlaybackSource>("waiting");
  const [parentTrack, setParentTrack] = useState<EmbedTrack | null>(null);
  const [lyrics, setLyrics] = useState<LyricsState>(EMPTY_LYRICS_STATE);
  const [clock, setClock] = useState(0);
  const fallbackTimer = useRef<number | null>(null);
  const parentLyricsTrackId = useRef<string | null | undefined>(undefined);
  const requestRef = useRef<{
    trackId: string;
    promise: Promise<LyricsState>;
  } | null>(null);
  const activeTrackRef = useRef<Track | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const activeLineRef = useRef<HTMLParagraphElement>(null);

  const localSnapshot = useSyncExternalStore(
    source === "local" ? nowPlayingStore.subscribe : noSubscribe,
    nowPlayingStore.getSnapshot,
    nowPlayingStore.getServerSnapshot,
  );

  useEffect(() => {
    if (window.parent === window) {
      setSource("local");
      return;
    }

    const selectParentSource = () => {
      setSource("parent");
      if (fallbackTimer.current !== null) {
        window.clearTimeout(fallbackTimer.current);
        fallbackTimer.current = null;
      }
    };

    const handleMessage = (event: MessageEvent<unknown>) => {
      if (event.source !== window.parent) return;

      const trackMessage = parseLyricsTrackMessage(event.data);
      if (trackMessage) {
        selectParentSource();
        setParentTrack(trackMessage.track);
        const nextTrackId = trackMessage.track?.id ?? null;
        if (parentLyricsTrackId.current !== nextTrackId) {
          parentLyricsTrackId.current = nextTrackId;
          setLyrics(
            trackMessage.track
              ? {
                  trackId: nextTrackId,
                  status:
                    trackMessage.track.lyrics.length > 0 ? "ready" : "empty",
                  lines: trackMessage.track.lyrics,
                }
              : EMPTY_LYRICS_STATE,
          );
        }
      }
    };

    window.addEventListener("message", handleMessage);
    window.parent.postMessage({ type: "lyrics:ready" }, "*");
    fallbackTimer.current = window.setTimeout(() => {
      setSource((current) => (current === "waiting" ? "local" : current));
      fallbackTimer.current = null;
    }, PARENT_HANDSHAKE_TIMEOUT_MS);

    return () => {
      window.removeEventListener("message", handleMessage);
      if (fallbackTimer.current !== null) {
        window.clearTimeout(fallbackTimer.current);
      }
    };
  }, []);

  const localTrack =
    localSnapshot.track !== "idle" && localSnapshot.track.isPlaying === true
      ? localSnapshot.track
      : null;
  const parentTrackForLyrics =
    source === "parent" && parentTrack
      ? toTrack(parentTrack)
      : null;
  const activeTrack =
    source === "parent"
      ? parentTrackForLyrics
      : source === "local"
        ? localTrack
        : null;
  const lyricsTrackId = activeTrack ? trackKey(activeTrack) : null;
  activeTrackRef.current = activeTrack;

  useEffect(() => {
    if (source === "parent") {
      requestRef.current = null;
      return;
    }

    if (!lyricsTrackId) {
      requestRef.current = null;
      setLyrics(EMPTY_LYRICS_STATE);
      return;
    }

    const currentTrack = activeTrackRef.current;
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
      if (
        active &&
        activeTrackRef.current &&
        trackKey(activeTrackRef.current) === result.trackId
      ) {
        setLyrics(result);
      }
    });

    return () => {
      active = false;
    };
  }, [lyricsTrackId, source]);

  const shouldTick =
    lyricsTrackId !== null &&
    activeTrack?.isPlaying === true;

  useEffect(() => {
    if (!shouldTick) return;
    setClock(Date.now());
    const timer = window.setInterval(() => setClock(Date.now()), 250);
    return () => window.clearInterval(timer);
  }, [shouldTick, lyricsTrackId]);

  const activeLyrics =
    lyrics.trackId === lyricsTrackId ? lyrics : EMPTY_LYRICS_STATE;
  const localProgress =
    source === "local" && activeTrack && clock > 0
      ? getPlaybackProgress(activeTrack, localSnapshot.seen, clock)
      : null;
  const parentProgressMs = parentTrack?.progressMs;
  const parentProgressIsReliable =
    source === "parent" && typeof parentProgressMs === "number";
  const parentElapsedMs =
    parentTrack && typeof parentProgressMs === "number"
      ? Math.max(
          0,
          parentProgressMs +
            (parentTrack.playing ? Math.max(clock - parentTrack.sentAt, 0) : 0),
        )
      : 0;
  const elapsedMs =
    source === "parent"
      ? parentTrack?.durationMs && parentTrack.durationMs > 0
        ? Math.min(parentElapsedMs, parentTrack.durationMs)
        : parentElapsedMs
      : localProgress?.elapsedMs ?? 0;
  const progressReliable =
    source === "parent"
      ? parentProgressIsReliable
      : localProgress?.reliable === true;
  const activeIndex =
    activeLyrics.status === "ready" && progressReliable
      ? findActiveLyricIndex(activeLyrics.lines, elapsedMs)
      : -1;

  useEffect(() => {
    if (activeIndex < 0 || !scrollRef.current || !activeLineRef.current) return;
    const container = scrollRef.current;
    const line = activeLineRef.current;
    const top = line.offsetTop - (container.clientHeight - line.clientHeight) / 2;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    container.scrollTo({ top, behavior: reducedMotion ? "instant" : "smooth" });
  }, [activeIndex, activeLyrics.lines]);

  return (
    <main className="lyrics-embed" aria-label="Letras sincronizadas">
      <div
        className={`lyrics-scroll${activeLyrics.status === "empty" ? " is-empty" : ""}`}
        ref={scrollRef}
        aria-live="polite"
      >
        {activeLyrics.status === "empty" && (
          <p className="lyrics-message">
            No hay letras disponibles para esta canción.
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
      </div>
    </main>
  );
}
