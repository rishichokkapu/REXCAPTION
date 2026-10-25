/** Subtitle data model and pure SRT/VTT formatting helpers. */

export interface Cue {
  id: number;
  /** Start time in milliseconds. */
  start: number;
  /** End time in milliseconds. */
  end: number;
  text: string;
  /** Optional speaker label, e.g. "Priya". */
  speaker?: string;
}

export interface FormatOptions {
  /** Prefix each cue with its speaker label. */
  speakers?: boolean;
  /** Wrap caption text to this many characters per line. */
  maxChars?: number;
  /** Maximum lines per caption when wrapping (extra words stay on the last line). */
  maxLines?: number;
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

/**
 * Parses "HH:MM:SS.mmm", "HH:MM:SS,mmm", "MM:SS.mmm" or "MM:SS" into milliseconds.
 * Returns null for anything else (including minutes/seconds of 60 or more).
 */
export function parseTimestamp(value: string): number | null {
  const m = value.trim().match(/^(?:(\d{1,2}):)?(\d{1,2}):(\d{1,2})(?:[.,](\d{1,3}))?$/);
  if (!m) return null;
  const h = Number(m[1] ?? 0);
  const min = Number(m[2]);
  const sec = Number(m[3]);
  const ms = Number((m[4] ?? "0").padEnd(3, "0"));
  if (min >= 60 || sec >= 60) return null;
  return ((h * 60 + min) * 60 + sec) * 1000 + ms;
}

/** Greedy word wrap. Reports overflow when a line or the line count exceeds the limits. */
export function fitCaption(text: string, maxChars: number, maxLines = 2) {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  for (const word of words) {
    const lastIdx = lines.length - 1;
    const last = lines[lastIdx];
    if (last !== undefined && (last + " " + word).length <= maxChars) lines[lastIdx] = `${last} ${word}`;
    else lines.push(word);
  }
  const overflow = lines.length > maxLines || lines.some((l) => l.length > maxChars);
  if (lines.length > maxLines) {
    const head = lines.slice(0, maxLines - 1);
    const tail = lines.slice(maxLines - 1).join(" ");
    return { lines: [...head, tail], overflow };
  }
  return { lines, overflow };
}

export function wrapCaption(text: string, maxChars: number, maxLines = 2): string {
  return fitCaption(text, maxChars, maxLines).lines.join("\n");
}

function cueBody(c: Cue, opts: FormatOptions, style: "srt" | "vtt"): string {
  const text = opts.maxChars ? wrapCaption(c.text, opts.maxChars, opts.maxLines ?? 2) : c.text;
  if (!opts.speakers || !c.speaker) return text;
  return style === "vtt" ? `<v ${c.speaker}>${text}` : `${c.speaker}: ${text}`;
}

export function toSRT(cues: Cue[], opts: FormatOptions = {}): string {
  return cues
    .map(
      (c, i) =>
        `${i + 1}\n${formatTimestamp(c.start, ",")} --> ${formatTimestamp(c.end, ",")}\n${cueBody(c, opts, "srt")}`,
    )
    .join("\n\n")
    .concat("\n");
}

export function toVTT(cues: Cue[], opts: FormatOptions = {}): string {
  const body = cues
    .map(
      (c) =>
        `${formatTimestamp(c.start, ".")} --> ${formatTimestamp(c.end, ".")}\n${cueBody(c, opts, "vtt")}`,
    )
    .join("\n\n");
  return `WEBVTT\n\n${body}\n`;
}

/** Joins cues into readable paragraphs; consecutive cues by the same speaker share one paragraph. */
export function cuesToParagraphs(cues: Cue[], speakers: boolean): string[] {
  const out: { speaker: string | undefined; text: string[] }[] = [];
  for (const c of cues) {
    const last = out[out.length - 1];
    const speaker = speakers ? c.speaker : undefined;
    if (last && last.speaker === speaker) last.text.push(c.text);
    else out.push({ speaker, text: [c.text] });
  }
  return out.map((p) => (p.speaker ? `${p.speaker}: ${p.text.join(" ")}` : p.text.join(" ")));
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
