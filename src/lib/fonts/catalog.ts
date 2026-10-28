/**
 * Caption font library: real Google Fonts families decoded from the generated
 * catalog (see scripts/generate-font-catalog.ts) plus pure search/filter helpers.
 */
import { FONT_ROWS } from "./catalog.generated";
import type { ScriptId } from "./scripts";

export type FontKind = "sans" | "serif" | "display" | "handwriting" | "mono";

export type FontCategoryId =
  | "formal"
  | "common"
  | "stylish"
  | "handwritten"
  | "serifsans"
  | "bold"
  | "cinematic"
  | "modern"
  | "cute"
  | "traditional";

export const FONT_CATEGORIES: { id: FontCategoryId; label: string }[] = [
  { id: "formal", label: "Formal & professional" },
  { id: "common", label: "Common & simple" },
  { id: "stylish", label: "Stylish & decorative" },
  { id: "handwritten", label: "Handwritten & signature" },
  { id: "serifsans", label: "Serif & sans-serif" },
  { id: "bold", label: "Bold & display" },
  { id: "cinematic", label: "Cinematic & social" },
  { id: "modern", label: "Modern & minimalist" },
  { id: "cute", label: "Cute & playful" },
  { id: "traditional", label: "Traditional & cultural" },
];

export interface FontEntry {
  family: string;
  kind: FontKind;
  /** "100..900" for variable fonts, otherwise "400;700". */
  weights: string;
  italic: boolean;
  scripts: ScriptId[];
  categories: FontCategoryId[];
  /** 0 = most popular. */
  rank: number;
}

const KIND: Record<string, FontKind> = { s: "sans", r: "serif", d: "display", h: "handwriting", m: "mono" };
const GENERIC: Record<FontKind, string> = {
  sans: "sans-serif",
  serif: "serif",
  display: "sans-serif",
  handwriting: "cursive",
  mono: "monospace",
};

export const FONTS: FontEntry[] = FONT_ROWS.map(([family, kind, weights, italic, scripts, cats], rank) => ({
  family,
  kind: KIND[kind] ?? "sans",
  weights,
  italic: italic === 1,
  scripts: scripts.split(" ") as ScriptId[],
  categories: cats.split(" ") as FontCategoryId[],
  rank,
}));

const BY_FAMILY = new Map(FONTS.map((f) => [f.family, f]));

export function getFontEntry(family: string): FontEntry | undefined {
  return BY_FAMILY.get(family);
}

export function supportsScript(font: FontEntry, script: ScriptId): boolean {
  if (font.scripts.includes(script)) return true;
  // Vietnamese and extended Latin fonts also cover basic Latin.
  return script === "latin" && (font.scripts.includes("latin-ext") || font.scripts.includes("vietnamese"));
}

export function countFontsForScript(script: ScriptId): number {
  return FONTS.filter((f) => supportsScript(f, script)).length;
}

/** CSS font-family value with script-aware fallbacks. */
export function fontStack(family: string): string {
  const generic = GENERIC[getFontEntry(family)?.kind ?? "sans"];
  return `"${family}", "Noto Sans Devanagari", "Noto Sans Telugu", "Noto Sans Tamil", ${generic}`;
}

function weightList(spec: string): number[] {
  if (spec.includes("..")) {
    const [min = 400, max = 400] = spec.split("..").map(Number);
    return [min, max];
  }
  return spec.split(";").map(Number);
}

export function availableWeightRange(font: FontEntry): { min: number; max: number } {
  const list = weightList(font.weights);
  return { min: Math.min(...list), max: Math.max(...list) };
}

/** The regular weight, or the closest the family actually ships. */
export function previewWeight(font: FontEntry): number {
  if (font.weights.includes("..")) {
    const { min, max } = availableWeightRange(font);
    return Math.min(max, Math.max(min, 400));
  }
  const list = weightList(font.weights);
  return list.reduce((best, w) => (Math.abs(w - 400) < Math.abs(best - 400) ? w : best), list[0] ?? 400);
}

const API = "https://fonts.googleapis.com/css2";
const familyParam = (family: string) => encodeURIComponent(family).replace(/%20/g, "+");

/**
 * Google Fonts css2 URLs. "preview" loads one weight for font cards;
 * "full" loads every weight. Italics are a separate URL so a family with
 * partial italic coverage can't break the main request.
 */
export function fontCssUrls(font: FontEntry, mode: "preview" | "full"): string[] {
  const fam = familyParam(font.family);
  if (mode === "preview") {
    const w = previewWeight(font);
    return [`${API}?family=${fam}${w === 400 ? "" : `:wght@${w}`}&display=swap`];
  }
  const single = font.weights === "400";
  const urls = [`${API}?family=${fam}${single ? "" : `:wght@${font.weights}`}&display=swap`];
  if (font.italic) {
    urls.push(
      font.weights.includes("..")
        ? `${API}?family=${fam}:ital,wght@1,${font.weights}&display=swap`
        : `${API}?family=${fam}:ital@1&display=swap`,
    );
  }
  return urls;
}

export interface FontFilter {
  query?: string;
  category?: FontCategoryId | "all" | "favorites" | "recent";
  /** Only fonts that can draw this script; null shows every font. */
  script?: ScriptId | null;
  favorites?: string[];
  recents?: string[];
  /** Families matching this float to the top (e.g. Nastaliq for Urdu). */
  prefer?: RegExp | undefined;
}

export function filterFonts(fonts: FontEntry[], f: FontFilter): FontEntry[] {
  const q = f.query?.trim().toLowerCase() ?? "";
  let list = fonts;
  if (f.script) list = list.filter((font) => supportsScript(font, f.script!));
  if (f.category === "favorites") {
    const set = new Set(f.favorites ?? []);
    list = list.filter((font) => set.has(font.family));
  } else if (f.category === "recent") {
    const order = f.recents ?? [];
    list = list.filter((font) => order.includes(font.family)).sort((a, b) => order.indexOf(a.family) - order.indexOf(b.family));
  } else if (f.category && f.category !== "all") {
    const cat = f.category;
    list = list.filter((font) => font.categories.includes(cat));
  }
  if (q) list = list.filter((font) => font.family.toLowerCase().includes(q));
  if (f.prefer && f.category !== "recent") {
    const re = f.prefer;
    list = [...list].sort((a, b) => Number(re.test(b.family)) - Number(re.test(a.family)));
  }
  return list;
}
