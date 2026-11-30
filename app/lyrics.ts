export type LyricLine = {
  timeMs: number;
  text: string;
};

export const LYRICS_SYNC_OFFSET_MS = 0;

const TIMESTAMP = /\[(\d+):([0-5]\d)(?:\.(\d{1,3}))?\]/g;

export function parseSyncedLyrics(value: string): LyricLine[] {
  const lines: LyricLine[] = [];

  for (const rawLine of value.split(/\r?\n/)) {
    const matches = [...rawLine.matchAll(TIMESTAMP)];
    if (matches.length === 0) continue;

    const text = rawLine.replace(TIMESTAMP, "").trim();
    if (!text) continue;

    for (const match of matches) {
      const minutes = Number(match[1]);
      const seconds = Number(match[2]);
      const milliseconds = Number((match[3] ?? "").padEnd(3, "0"));
      lines.push({
        timeMs: (minutes * 60 + seconds) * 1000 + milliseconds,
        text,
      });
    }
  }

  return lines.sort((first, second) => first.timeMs - second.timeMs);
}

export function findActiveLyricIndex(
  lines: LyricLine[],
  elapsedMs: number,
  offsetMs = LYRICS_SYNC_OFFSET_MS,
) {
  const adjustedElapsedMs = elapsedMs + offsetMs;
  let low = 0;
  let high = lines.length - 1;
  let activeIndex = -1;

  while (low <= high) {
    const middle = Math.floor((low + high) / 2);
    if (adjustedElapsedMs >= lines[middle].timeMs) {
      activeIndex = middle;
      low = middle + 1;
    } else {
      high = middle - 1;
    }
  }

  return activeIndex;
}
