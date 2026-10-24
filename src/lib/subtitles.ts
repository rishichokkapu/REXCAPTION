/** Subtitle data model and pure SRT/VTT formatting helpers. */

export interface Cue {
  id: number;
  /** Start time in milliseconds. */
  start: number;
  /** End time in milliseconds. */
  end: number;
  text: string;
}

function pad(n: number, size = 2) {
  return String(n).padStart(size, "0");
}

/** Formats milliseconds as HH:MM:SS<sep>mmm. SRT uses ",", VTT uses ".". */
export function formatTimestamp(ms: number, separator: "," | "." = ","): string {
  const safe = Math.max(0, Math.round(ms));
  const h = Math.floor(safe / 3_600_000);
  const m = Math.floor((safe % 3_600_000) / 60_000);
  const s = Math.floor((safe % 60_000) / 1000);
  const milli = safe % 1000;
  return `${pad(h)}:${pad(m)}:${pad(s)}${separator}${pad(milli, 3)}`;
}

export function toSRT(cues: Cue[]): string {
  return cues
    .map(
      (c, i) =>
        `${i + 1}\n${formatTimestamp(c.start, ",")} --> ${formatTimestamp(c.end, ",")}\n${c.text}`,
    )
    .join("\n\n")
    .concat("\n");
}

export function toVTT(cues: Cue[]): string {
  const body = cues
    .map((c) => `${formatTimestamp(c.start, ".")} --> ${formatTimestamp(c.end, ".")}\n${c.text}`)
    .join("\n\n");
  return `WEBVTT\n\n${body}\n`;
}

/**
 * Applies translated text to cues while keeping every original timestamp.
 * `translations` must be index-aligned with `cues`.
 */
export function applyTranslation(cues: Cue[], translations: string[]): Cue[] {
  return cues.map((c, i) => ({ ...c, text: translations[i] ?? c.text }));
}

export function formatDuration(ms: number): string {
  const total = Math.round(ms / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${pad(s)}`;
}
