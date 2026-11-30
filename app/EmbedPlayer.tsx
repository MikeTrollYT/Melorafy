"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Melorafy, { type Variant } from "./Melorafy";
import { requestLyrics, trackKey } from "./lyrics-client";
import type { LyricsState } from "./lyrics-client";
import type { EmbedTrack } from "./embed-messages";
import {
  getPlaybackProgress,
  nowPlayingStore,
  type NowPlayingSnapshot,
} from "./now-playing";

type TrackMessage = {
  type: "now-playing:track";
  track: EmbedTrack | null;
};

type PreparedPlayback = {
  snapshot: NowPlayingSnapshot;
  message: TrackMessage | null;
};

function makeTrackMessage(
  snapshot: NowPlayingSnapshot,
  lyrics: LyricsState["lines"],
): TrackMessage {
  const track = snapshot.track;
  if (track === "idle") {
    return { type: "now-playing:track", track: null };
  }

  const progress = getPlaybackProgress(track, snapshot.seen, snapshot.now);
  return {
    type: "now-playing:track",
    track: {
      id: trackKey(track),
      title: track.title ?? "",
      artists: track.artist ? [track.artist] : [],
      album: track.album ?? "",
      durationMs: track.durationMs ?? null,
      progressMs: progress.reliable ? Math.round(progress.elapsedMs) : null,
      sentAt: snapshot.now,
      playing: track.isPlaying === true,
      lyrics,
    },
  };
}

export default function EmbedPlayer({ variant }: { variant: Variant }) {
  const snapshot = useSyncExternalStore(
    nowPlayingStore.subscribe,
    nowPlayingStore.getSnapshot,
    nowPlayingStore.getServerSnapshot,
  );
  const [prepared, setPrepared] = useState<PreparedPlayback>(() => ({
    snapshot: nowPlayingStore.getServerSnapshot(),
    message: null,
  }));
  const snapshotRef = useRef(snapshot);
  const preparedRef = useRef(prepared);
  const preparedTrackKeyRef = useRef<string | null | undefined>(undefined);
  const lyricRequestRef = useRef<{
    trackKey: string;
    promise: Promise<LyricsState>;
  } | null>(null);
  const lastSentPlaying = useRef<boolean | null>(null);
  const lastSentMessageKey = useRef<string | null>(null);

  snapshotRef.current = snapshot;
  preparedRef.current = prepared;

  const incomingTrackKey =
    snapshot.track === "idle" ? null : trackKey(snapshot.track);
  const playing =
    snapshot.track !== "idle" && snapshot.track.isPlaying === true;

  useEffect(() => {
    if (!snapshot.hasLoaded || snapshot.error !== null) return;

    if (incomingTrackKey === null) {
      if (preparedTrackKeyRef.current !== null) {
        preparedTrackKeyRef.current = null;
        lyricRequestRef.current = null;
        const message = makeTrackMessage(snapshot, []);
        setPrepared({ snapshot, message });
      }
      return;
    }

    if (preparedTrackKeyRef.current === incomingTrackKey) return;
    if (snapshot.track === "idle") return;

    let active = true;
    let pending = lyricRequestRef.current;
    if (!pending || pending.trackKey !== incomingTrackKey) {
      pending = {
        trackKey: incomingTrackKey,
        promise: requestLyrics(snapshot.track),
      };
      lyricRequestRef.current = pending;
    }

    void pending.promise.then((result) => {
      const latest = snapshotRef.current;
      const latestTrackKey =
        latest.track === "idle" ? null : trackKey(latest.track);
      if (
        !active ||
        !latest.hasLoaded ||
        latest.error !== null ||
        latestTrackKey !== incomingTrackKey
      ) {
        return;
      }

      preparedTrackKeyRef.current = incomingTrackKey;
      setPrepared({
        snapshot: latest,
        message: makeTrackMessage(latest, result.lines),
      });
    });

    return () => {
      active = false;
    };
  }, [incomingTrackKey, snapshot.error, snapshot.hasLoaded]);

  useEffect(() => {
    if (
      !snapshot.hasLoaded ||
      snapshot.error !== null ||
      incomingTrackKey !== preparedTrackKeyRef.current
    ) {
      return;
    }

    const currentMessage = preparedRef.current.message;
    const lyrics = currentMessage?.track?.lyrics ?? [];
    setPrepared({
      snapshot,
      message: makeTrackMessage(snapshot, lyrics),
    });
  }, [incomingTrackKey, snapshot.error, snapshot.hasLoaded, snapshot.now]);

  useEffect(() => {
    if (
      !snapshot.hasLoaded ||
      snapshot.error !== null ||
      window.parent === window ||
      lastSentPlaying.current === playing
    ) {
      return;
    }

    window.parent.postMessage(
      { type: "now-playing:state", playing },
      "*",
    );
    lastSentPlaying.current = playing;
  }, [playing, snapshot.error, snapshot.hasLoaded]);

  const message = prepared.message;
  const messageTrack = message?.track ?? null;
  const progressSecond =
    messageTrack?.playing && typeof messageTrack.progressMs === "number"
      ? Math.floor(messageTrack.progressMs / 1000)
      : null;
  const messageKey = JSON.stringify([
    messageTrack?.id ?? null,
    messageTrack?.playing ?? false,
    progressSecond,
  ]);

  useEffect(() => {
    if (
      !message ||
      window.parent === window ||
      lastSentMessageKey.current === messageKey
    ) {
      return;
    }

    window.parent.postMessage(message, "*");
    lastSentMessageKey.current = messageKey;
  }, [message, messageKey]);

  return <Melorafy variant={variant} playbackSnapshot={prepared.snapshot} />;
}
