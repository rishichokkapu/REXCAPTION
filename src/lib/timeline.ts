/** Pure timeline editing helpers for the Caption Editor (unit tested). Times are milliseconds. */
import type { EditorCue, EditorDoc } from "./editor-doc";
import { parseTimestamp, type Cue } from "./subtitles";

/** Shortest caption the timeline allows when trimming or splitting. */
export const MIN_CUE_MS = 200;

const nextId = (doc: EditorDoc) => doc.cues.reduce((m, c) => Math.max(m, c.id), 0) + 1;
const sortCues = (cues: EditorCue[]) => [...cues].sort((a, b) => a.start - b.start || a.id - b.id);

/** Moves a whole caption, keeping its length; never before 0. */
export function moveCueTo(doc: EditorDoc, id: number, start: number): EditorDoc {
  return {
    ...doc,
    cues: doc.cues.map((c) => {
      if (c.id !== id) return c;
      const len = c.end - c.start;
      const s = Math.max(0, Math.round(start));
      return { ...c, start: s, end: s + len };
    }),
  };
}

/** Drags one edge of a caption; the caption never gets shorter than MIN_CUE_MS. */
export function trimCue(doc: EditorDoc, id: number, edge: "start" | "end", at: number): EditorDoc {
  return {
    ...doc,
    cues: doc.cues.map((c) => {
      if (c.id !== id) return c;
      const t = Math.round(at);
      return edge === "start"
        ? { ...c, start: Math.max(0, Math.min(t, c.end - MIN_CUE_MS)) }
        : { ...c, end: Math.max(t, c.start + MIN_CUE_MS) };
    }),
  };
}

/**
 * Splits a caption at `at`. Words are divided in proportion to the time on each side,
 * so no words are lost or invented. Returns null when the split point is too close to an edge.
 */
export function splitCue(doc: EditorDoc, id: number, at: number): { doc: EditorDoc; id: number } | null {
  const cue = doc.cues.find((c) => c.id === id);
  if (!cue || at - cue.start < MIN_CUE_MS || cue.end - at < MIN_CUE_MS) return null;
  const words = cue.text.trim().split(/\s+/).filter(Boolean);
  const ratio = (at - cue.start) / (cue.end - cue.start);
  const cut = words.length < 2 ? words.length : Math.min(words.length - 1, Math.max(1, Math.round(words.length * ratio)));
  const newId = nextId(doc);
  const first: EditorCue = { ...cue, end: Math.round(at), text: words.slice(0, cut).join(" ") };
  const second: EditorCue = { ...cue, id: newId, start: Math.round(at), text: words.slice(cut).join(" ") };
  const cues = doc.cues.flatMap((c) => (c.id === id ? [first, second] : [c]));
  return { doc: { ...doc, cues }, id: newId };
}

/** Merges a caption with the next one in time; keeps the first caption's style. */
export function mergeWithNext(doc: EditorDoc, id: number): EditorDoc | null {
  const sorted = sortCues(doc.cues);
  const i = sorted.findIndex((c) => c.id === id);
  const a = sorted[i];
  const b = sorted[i + 1];
  if (!a || !b) return null;
  const merged: EditorCue = { ...a, end: Math.max(a.end, b.end), text: `${a.text.trim()} ${b.text.trim()}`.trim() };
  return { ...doc, cues: doc.cues.filter((c) => c.id !== b.id).map((c) => (c.id === a.id ? merged : c)) };
}

/** Copies a caption (text, timing length and style) to start right where it ends. */
export function duplicateCue(doc: EditorDoc, id: number): { doc: EditorDoc; id: number } | null {
  const cue = doc.cues.find((c) => c.id === id);
  if (!cue) return null;
  const newId = nextId(doc);
  const len = cue.end - cue.start;
  const copy: EditorCue = { ...cue, id: newId, start: cue.end, end: cue.end + len, ...(cue.style ? { style: { ...cue.style } } : {}) };
  const idx = doc.cues.indexOf(cue);
  const cues = [...doc.cues];
  cues.splice(idx + 1, 0, copy);
  return { doc: { ...doc, cues }, id: newId };
}

/** Puts overlapping captions on separate rows so every block stays visible. */
export function assignLanes(cues: Cue[]): Map<number, number> {
  const lanes = new Map<number, number>();
  const laneEnds: number[] = [];
  for (const c of sortCues(cues)) {
    let lane = laneEnds.findIndex((end) => end <= c.start);
    if (lane === -1) lane = laneEnds.length;
    laneEnds[lane] = c.end;
    lanes.set(c.id, lane);
  }
  return lanes;
}

/** Picks a ruler step (ms) so labels sit roughly `minPx` apart at this zoom. */
export function rulerStep(pxPerSec: number, minPx = 80): number {
  const steps = [100, 250, 500, 1000, 2000, 5000, 10_000, 15_000, 30_000, 60_000, 120_000, 300_000, 600_000];
  return steps.find((s) => (s / 1000) * pxPerSec >= minPx) ?? 600_000;
}

/**
 * Reads SRT or WebVTT text into cues. Timestamps are kept exactly as written.
 * Throws when no valid cue is found.
 */
export function parseSubtitles(text: string): Cue[] {
  const blocks = text.replace(/\r/g, "").replace(/^\uFEFF/, "").split(/\n\s*\n/);
  const cues: Cue[] = [];
  const arrow = /^\s*(\S+)\s+-->\s+(\S+)/;
  for (const block of blocks) {
    const lines = block.split("\n");
    const ti = lines.findIndex((l) => arrow.test(l));
    if (ti === -1) continue;
    const m = arrow.exec(lines[ti] ?? "");
    const start = parseTimestamp(normalizeStamp(m?.[1] ?? ""));
    const end = parseTimestamp(normalizeStamp(m?.[2] ?? ""));
    const body = lines.slice(ti + 1).join("\n").replace(/<[^>]+>/g, "").trim();
    if (start === null || end === null || end <= start || !body) continue;
    cues.push({ id: cues.length + 1, start, end, text: body });
  }
  if (cues.length === 0) throw new Error("No captions with valid timestamps were found in this file.");
  return cues;
}

/** VTT allows "mm:ss.mmm"; make it "hh:mm:ss.mmm" for the shared parser. */
function normalizeStamp(v: string) {
  return v.split(":").length === 2 ? `00:${v}` : v;
}

/**
 * Reduces raw audio samples to `buckets` peak values (0..1), the real loudness envelope
 * drawn on the audio track.
 */
export function computePeaks(samples: Float32Array, buckets: number): Float32Array {
  const out = new Float32Array(Math.max(0, buckets));
  if (buckets <= 0 || samples.length === 0) return out;
  const size = samples.length / buckets;
  for (let b = 0; b < buckets; b++) {
    const from = Math.floor(b * size);
    const to = Math.min(samples.length, Math.max(from + 1, Math.floor((b + 1) * size)));
    let max = 0;
    for (let i = from; i < to; i++) {
      const v = Math.abs(samples[i] ?? 0);
      if (v > max) max = v;
    }
    out[b] = Math.min(1, max);
  }
  return out;
}
