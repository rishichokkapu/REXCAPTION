/** Caption Editor document model and pure editing helpers (unit tested). */
import { FONT_SIZE_RANGE, type CaptionStyle, type PresetStyle } from "./caption-style";
import { BCP47, countWords, detectScript } from "./caption-layout";
import type { Cue } from "./subtitles";

export interface EditorCue extends Cue {
  /** Per-line style overrides on top of the all-lines style. */
  style?: Partial<CaptionStyle> | undefined;
  /** Stacking order when lines overlap in time; higher sits on top. */
  layer?: number;
}

export interface EditorDoc {
  base: CaptionStyle;
  cues: EditorCue[];
}

/** "all" edits every line (bulk); "line" edits only the selected line. */
export type StyleScope = "all" | "line";

export function resolveStyle(base: CaptionStyle, cue?: EditorCue): CaptionStyle {
  return cue?.style ? { ...base, ...cue.style } : base;
}

export function hasOverride(cue?: EditorCue): boolean {
  return Boolean(cue?.style && Object.keys(cue.style).length > 0);
}

/**
 * Applies a style change. Bulk changes update the all-lines style and clear
 * the same keys from per-line overrides so every line really changes.
 */
export function applyStylePatch(
  doc: EditorDoc,
  scope: StyleScope,
  selectedId: number | null,
  patch: Partial<CaptionStyle>,
): EditorDoc {
  if (scope === "line" && selectedId !== null) {
    return {
      ...doc,
      cues: doc.cues.map((c) => (c.id === selectedId ? { ...c, style: { ...c.style, ...patch } } : c)),
    };
  }
  const keys = Object.keys(patch) as (keyof CaptionStyle)[];
  return {
    base: { ...doc.base, ...patch },
    cues: doc.cues.map((c) => {
      if (!c.style) return c;
      const style = { ...c.style };
      keys.forEach((k) => delete style[k]);
      return { ...c, style: Object.keys(style).length ? style : undefined };
    }),
  };
}

/** Presets change the look only — the caption keeps its position. */
export function presetPatch(preset: PresetStyle): Partial<CaptionStyle> {
  const { x: _x, y: _y, ...rest } = preset as Partial<CaptionStyle>;
  return rest;
}

/** Changes only the all-lines style; per-line overrides made in Advanced Mode are kept. */
export function patchBase(doc: EditorDoc, patch: Partial<CaptionStyle>): EditorDoc {
  return { ...doc, base: { ...doc.base, ...patch } };
}

/**
 * Beginner Mode edits. Changes go to the all-lines style, except settings the
 * given line already has its own value for (set in Advanced Mode): those
 * change on that line only, so Advanced work is never erased.
 */
export function patchShared(doc: EditorDoc, cueId: number | null, patch: Partial<CaptionStyle>): EditorDoc {
  const cue = cueId === null ? undefined : doc.cues.find((c) => c.id === cueId);
  const own = cue?.style ?? {};
  const toLine: Partial<CaptionStyle> = {};
  const toBase: Partial<CaptionStyle> = {};
  (Object.keys(patch) as (keyof CaptionStyle)[]).forEach((k) => {
    Object.assign(k in own ? toLine : toBase, { [k]: patch[k] });
  });
  let next = Object.keys(toBase).length ? patchBase(doc, toBase) : doc;
  if (cue && Object.keys(toLine).length) {
    next = { ...next, cues: next.cues.map((c) => (c.id === cue.id ? { ...c, style: { ...c.style, ...toLine } } : c)) };
  }
  return next;
}

export function resetLineStyle(doc: EditorDoc, id: number): EditorDoc {
  return { ...doc, cues: doc.cues.map((c) => (c.id === id ? { ...c, style: undefined } : c)) };
}

export function moveLayer(doc: EditorDoc, id: number, delta: 1 | -1): EditorDoc {
  return {
    ...doc,
    cues: doc.cues.map((c) => (c.id === id ? { ...c, layer: Math.max(0, Math.min(9, (c.layer ?? 0) + delta)) } : c)),
  };
}

/** Lines visible at `time`, lowest layer first so the top layer renders last. */
export function activeCues(cues: EditorCue[], time: number): EditorCue[] {
  return cues
    .filter((c) => time >= c.start && time < c.end)
    .sort((a, b) => (a.layer ?? 0) - (b.layer ?? 0));
}

export function activeWordIndex(cue: Cue, time: number): number {
  const words = countWords(cue.text, BCP47[detectScript(cue.text)]);
  const progress = (time - cue.start) / Math.max(1, cue.end - cue.start);
  return Math.max(0, Math.min(words - 1, Math.floor(progress * words)));
}

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/**
 * Keeps a caption box inside the frame. `x`/`y` are the box centre and
 * `w`/`h` its size, all as % of the frame. Oversized boxes are centred.
 */
export function clampCenter(x: number, y: number, w: number, h: number, margin = 0): { x: number; y: number } {
  const room = 100 - margin * 2;
  return {
    x: w >= room ? 50 : clamp(x, margin + w / 2, 100 - margin - w / 2),
    y: h >= room ? 50 : clamp(y, margin + h / 2, 100 - margin - h / 2),
  };
}

/** Snaps to the frame's centre lines when within `threshold` %. */
export function snapToCenter(v: number, threshold = 1.5): { value: number; snapped: boolean } {
  return Math.abs(v - 50) <= threshold ? { value: 50, snapped: true } : { value: v, snapped: false };
}

/** Font size after dragging a resize handle from `startDist` to `dist` px from the caption centre. */
export function scaledFontSize(startSize: number, startDist: number, dist: number): number {
  const ratio = startDist > 0 ? dist / startDist : 1;
  return clampFontSize(startSize * ratio);
}

export function clampFontSize(size: number): number {
  return Math.round(clamp(size, FONT_SIZE_RANGE.min, FONT_SIZE_RANGE.max));
}

/** Edits one line's text, timing or speaker; style overrides are untouched. */
export function updateCue(doc: EditorDoc, id: number, patch: Partial<Omit<Cue, "id">>): EditorDoc {
  return { ...doc, cues: doc.cues.map((c) => (c.id === id ? { ...c, ...patch } : c)) };
}

export const NEW_CUE_MS = 2000;

/**
 * Inserts a new line after `afterId` (or at the end when null), starting
 * where that line ends. Returns the new document and the new line's id.
 */
export function addCueAfter(doc: EditorDoc, afterId: number | null, text = "New caption"): { doc: EditorDoc; id: number } {
  const id = doc.cues.reduce((m, c) => Math.max(m, c.id), 0) + 1;
  const idx = afterId === null ? doc.cues.length - 1 : doc.cues.findIndex((c) => c.id === afterId);
  const anchor = doc.cues[idx];
  const start = anchor ? anchor.end : 0;
  const cue: EditorCue = { id, start, end: start + NEW_CUE_MS, text };
  const cues = [...doc.cues];
  cues.splice(idx + 1, 0, cue);
  return { doc: { ...doc, cues }, id };
}

export function removeCue(doc: EditorDoc, id: number): EditorDoc {
  return { ...doc, cues: doc.cues.filter((c) => c.id !== id) };
}

/** Every font family the document uses (all-lines style first). */
export function usedFontFamilies(doc: EditorDoc): string[] {
  const set = new Set([doc.base.fontFamily]);
  doc.cues.forEach((c) => c.style?.fontFamily && set.add(c.style.fontFamily));
  return [...set];
}
