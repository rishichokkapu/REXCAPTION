/**
 * Caption layout helpers: script/direction detection, word segmentation,
 * fallback fonts and compatibility warnings. Pure functions — the browser does
 * the shaping and line breaking; these never change the caption's text.
 */
import type { CaptionStyle } from "./caption-style";
import { getFontEntry, supportsScript } from "./fonts/catalog";
import { SCRIPTS, type ScriptId } from "./fonts/scripts";

/** Unicode ranges per script (first match wins). */
const RANGES: [ScriptId, RegExp][] = [
  ["devanagari", /[\u0900-\u097F\uA8E0-\uA8FF]/u],
  ["bengali", /[\u0980-\u09FF]/u],
  ["gurmukhi", /[\u0A00-\u0A7F]/u],
  ["gujarati", /[\u0A80-\u0AFF]/u],
  ["oriya", /[\u0B00-\u0B7F]/u],
  ["tamil", /[\u0B80-\u0BFF]/u],
  ["telugu", /[\u0C00-\u0C7F]/u],
  ["kannada", /[\u0C80-\u0CFF]/u],
  ["malayalam", /[\u0D00-\u0D7F]/u],
  ["sinhala", /[\u0D80-\u0DFF]/u],
  ["thai", /[\u0E00-\u0E7F]/u],
  ["arabic", /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/u],
  ["hebrew", /[\u0590-\u05FF]/u],
  ["japanese", /[\u3040-\u30FF\u31F0-\u31FF]/u],
  ["korean", /[\uAC00-\uD7AF\u1100-\u11FF\u3130-\u318F]/u],
  ["chinese-simplified", /[\u4E00-\u9FFF\u3400-\u4DBF]/u],
  ["cyrillic", /[\u0400-\u04FF]/u],
  ["greek", /[\u0370-\u03FF]/u],
  ["ol-chiki", /[\u1C50-\u1C7F]/u],
  ["meetei-mayek", /[\uABC0-\uABFF]/u],
  ["vietnamese", /[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/iu],
];

/** The script most of the text's letters belong to (Latin when none match). */
export function detectScript(text: string): ScriptId {
  const counts = new Map<ScriptId, number>();
  for (const ch of text) {
    for (const [id, re] of RANGES) {
      if (re.test(ch)) {
        counts.set(id, (counts.get(id) ?? 0) + 1);
        break;
      }
    }
  }
  // Japanese text mixes kana with kanji; any kana means Japanese.
  if (counts.has("japanese") && counts.has("chinese-simplified")) {
    counts.set("japanese", (counts.get("japanese") ?? 0) + (counts.get("chinese-simplified") ?? 0));
    counts.delete("chinese-simplified");
  }
  let best: ScriptId = "latin";
  let max = 0;
  counts.forEach((n, id) => {
    if (n > max) {
      best = id;
      max = n;
    }
  });
  return best;
}

export const RTL_SCRIPTS: ScriptId[] = ["arabic", "hebrew"];
export const isRtl = (script: ScriptId) => RTL_SCRIPTS.includes(script);

/** Scripts written without spaces between words. */
const NO_SPACE: ScriptId[] = ["japanese", "chinese-simplified", "thai"];
/** Scripts with no upper/lower case. */
const CASELESS = new Set<ScriptId>(Object.keys(SCRIPTS).filter((s) => !["latin", "latin-ext", "vietnamese", "cyrillic", "greek"].includes(s)) as ScriptId[]);
/** Scripts whose letters join, so extra letter spacing breaks them apart. */
const JOINED: ScriptId[] = ["arabic", "devanagari", "bengali", "gurmukhi", "oriya", "malayalam", "telugu", "kannada", "tamil", "gujarati", "sinhala"];

export const BCP47: Record<ScriptId, string> = {
  latin: "en", "latin-ext": "en", vietnamese: "vi", devanagari: "hi", telugu: "te", tamil: "ta", kannada: "kn",
  malayalam: "ml", bengali: "bn", gujarati: "gu", gurmukhi: "pa", oriya: "or", arabic: "ar", "ol-chiki": "sat",
  "meetei-mayek": "mni", sinhala: "si", cyrillic: "ru", greek: "el", hebrew: "he", thai: "th", japanese: "ja",
  korean: "ko", "chinese-simplified": "zh",
};

/** Noto families (verified in the catalog) that cover each script. */
export const FALLBACK_FONT: Record<ScriptId, string> = {
  latin: "Noto Sans", "latin-ext": "Noto Sans", vietnamese: "Noto Sans", cyrillic: "Noto Sans", greek: "Noto Sans",
  devanagari: "Noto Sans Devanagari", telugu: "Noto Sans Telugu", tamil: "Noto Sans Tamil", kannada: "Noto Sans Kannada",
  malayalam: "Noto Sans Malayalam", bengali: "Noto Sans Bengali", gujarati: "Noto Sans Gujarati", gurmukhi: "Noto Sans Gurmukhi",
  oriya: "Noto Sans Oriya", arabic: "Noto Naskh Arabic", "ol-chiki": "Noto Sans Ol Chiki", "meetei-mayek": "Noto Sans Meetei Mayek",
  sinhala: "Noto Sans Sinhala", hebrew: "Noto Sans Hebrew", thai: "Noto Sans Thai", japanese: "Noto Sans JP",
  korean: "Noto Sans KR", "chinese-simplified": "Noto Sans SC",
};

export interface Segment {
  text: string;
  /** True for words; false for spaces and punctuation. */
  word: boolean;
}

/**
 * Splits text into words and separators without losing a single character,
 * using the browser's word segmenter (handles Chinese, Japanese and Thai).
 */
export function segmentWords(text: string, lang = "en"): Segment[] {
  const Seg = (Intl as unknown as { Segmenter?: typeof Intl.Segmenter }).Segmenter;
  if (Seg) {
    const out: Segment[] = [];
    for (const s of new Seg(lang, { granularity: "word" }).segment(text)) out.push({ text: s.segment, word: Boolean(s.isWordLike) });
    return out;
  }
  return text.split(/(\s+)/).filter(Boolean).map((t) => ({ text: t, word: !/^\s+$/.test(t) }));
}

export function countWords(text: string, lang = "en"): number {
  return Math.max(1, segmentWords(text, lang).filter((s) => s.word).length);
}

/** Lines a block occupies, from its laid-out height. */
export function lineCount(contentHeight: number, lineHeightPx: number): number {
  if (lineHeightPx <= 0) return 1;
  return Math.max(1, Math.round(contentHeight / lineHeightPx));
}

export interface LayoutWarning {
  id: string;
  message: string;
}

/** Honest compatibility notes for a style + text. Never changes anything. */
export function compatibilityWarnings(style: CaptionStyle, text: string): LayoutWarning[] {
  const script = detectScript(text);
  const label = SCRIPTS[script].label;
  const out: LayoutWarning[] = [];
  const font = getFontEntry(style.fontFamily);
  if (!font) {
    out.push({ id: "font-unknown", message: `${style.fontFamily} isn't in the library, so a fallback font is shown.` });
  } else if (!supportsScript(font, script)) {
    out.push({
      id: "font-script",
      message: `${font.family} has no ${label} letters. Those letters are drawn in ${FALLBACK_FONT[script]} instead — pick a ${label} font for a matching look.`,
    });
  }
  if (style.textCase !== "none" && CASELESS.has(script)) {
    out.push({ id: "case", message: `${label} has no capital letters, so the text-case setting has no effect.` });
  }
  if (style.letterSpacing > 2 && JOINED.includes(script)) {
    out.push({ id: "spacing", message: `Letter spacing can pull ${label} letters apart. Keep it near 0.` });
  }
  if (style.italic && script !== "latin" && font && !font.italic) {
    out.push({ id: "italic", message: `${font.family} has no italic, so the browser slants it artificially.` });
  }
  if (style.animation === "typewriter" && (isRtl(script) || NO_SPACE.includes(script))) {
    out.push({ id: "typewriter", message: `The typewriter effect reveals left to right and may look odd for ${label}.` });
  }
  if (style.align === "justify" && NO_SPACE.includes(script)) {
    out.push({ id: "justify", message: `Justified alignment spreads ${label} characters unevenly.` });
  }
  if (style.fontSize < 28) {
    out.push({ id: "small", message: "This size may be hard to read on phones." });
  }
  return out;
}
