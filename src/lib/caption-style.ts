/** Caption styling model shared by the editor, previews and (later) the renderer. */
import type { CSSProperties } from "react";

export type CaptionAnimation = "none" | "fade" | "pop" | "slide-up" | "bounce" | "typewriter";
export type CaptionEffect = "none" | "glow" | "neon" | "retro";
export type CaptionBackground = "none" | "box" | "pill";
export type CaptionAlign = "left" | "center" | "right" | "justify";
export type CaptionCase = "none" | "upper" | "lower" | "title";

export interface CaptionStyle {
  /** Google Fonts family name, e.g. "Montserrat". */
  fontFamily: string;
  /** Pixel size at a 1080px reference frame; previews scale it to fit. */
  fontSize: number;
  fontWeight: number;
  italic: boolean;
  underline: boolean;
  align: CaptionAlign;
  textColor: string;
  highlightColor: string;
  highlightWords: boolean;
  strokeColor: string;
  strokeWidth: number;
  shadow: boolean;
  shadowColor: string;
  /** 0-100, blur radius in hundredths of an em. */
  shadowBlur: number;
  background: CaptionBackground;
  backgroundColor: string;
  backgroundOpacity: number; // 0-100
  /** Background padding, hundredths of an em (horizontal; vertical is a quarter of it). */
  padding: number;
  letterSpacing: number; // em * 100
  lineHeight: number; // multiplier * 100
  /** Display-only case change; the transcript text is never rewritten. */
  textCase: CaptionCase;
  animation: CaptionAnimation;
  effect: CaptionEffect;
  /** Degrees, -45..45. */
  rotation: number;
  /** Caption centre as % of frame width (0-100). */
  x: number;
  /** Caption centre as % of frame height (0-100). */
  y: number;
  /** Maximum caption width as % of frame width before wrapping. */
  boxWidth: number;
  /** Maximum characters per line (0 = only the box width limits it). */
  maxChars: number;
  /** Lines per caption before the editor warns (text is never cut). */
  maxLines: number;
  /** Balance line lengths when a caption wraps. */
  balance: boolean;
}

export const FONT_SIZE_RANGE = { min: 12, max: 160 } as const;

export const COLOR_PRESETS = ["#FFFFFF", "#F5D27A", "#FFE066", "#00E5FF", "#FF4D8D", "#7CFF6B", "#111111"];

export const ANIMATIONS: { id: CaptionAnimation; label: string }[] = [
  { id: "none", label: "None" },
  { id: "fade", label: "Fade" },
  { id: "pop", label: "Pop" },
  { id: "slide-up", label: "Slide up" },
  { id: "bounce", label: "Bounce" },
  { id: "typewriter", label: "Typewriter" },
];

export const EFFECTS: { id: CaptionEffect; label: string }[] = [
  { id: "none", label: "None" },
  { id: "glow", label: "Glow" },
  { id: "neon", label: "Neon" },
  { id: "retro", label: "Retro" },
];

export const TEXT_CASES: { id: CaptionCase; label: string }[] = [
  { id: "none", label: "As typed" },
  { id: "upper", label: "UPPER" },
  { id: "lower", label: "lower" },
  { id: "title", label: "Title" },
];

export const ANIMATION_CLASS: Record<CaptionAnimation, string> = {
  none: "",
  fade: "anim-cap-fade",
  pop: "anim-cap-pop",
  "slide-up": "anim-cap-slide-up",
  bounce: "anim-cap-bounce",
  typewriter: "anim-cap-type",
};

export const DEFAULT_CAPTION_STYLE: CaptionStyle = {
  fontFamily: "Montserrat",
  fontSize: 44,
  fontWeight: 800,
  italic: false,
  underline: false,
  align: "center",
  textColor: "#FFFFFF",
  highlightColor: "#F5D27A",
  highlightWords: true,
  strokeColor: "#000000",
  strokeWidth: 2,
  shadow: true,
  shadowColor: "#000000",
  shadowBlur: 30,
  background: "none",
  backgroundColor: "#000000",
  backgroundOpacity: 55,
  padding: 60,
  letterSpacing: 0,
  lineHeight: 120,
  textCase: "none",
  animation: "pop",
  effect: "none",
  rotation: 0,
  x: 50,
  y: 85,
  boxWidth: 88,
  maxChars: 0,
  maxLines: 2,
  balance: true,
};

/** Keys a preset may set. Position is never part of a preset, so captions stay where users put them. */
export type PresetStyle = Partial<Omit<CaptionStyle, "x" | "y">>;

/** Beginner Mode's quick font grid (unchanged set). `sample` shows the font's own script. */
export const BEGINNER_FONTS: { family: string; sample: string }[] = [
  { family: "Montserrat", sample: "Aa Caption" },
  { family: "Bebas Neue", sample: "Aa Caption" },
  { family: "Anton", sample: "Aa Caption" },
  { family: "Oswald", sample: "Aa Caption" },
  { family: "Manrope", sample: "Aa Caption" },
  { family: "Poppins", sample: "Aa Caption" },
  { family: "Playfair Display", sample: "Aa Caption" },
  { family: "Instrument Serif", sample: "Aa Caption" },
  { family: "Caveat", sample: "Aa Caption" },
  { family: "Roboto Condensed", sample: "Aa Caption" },
  { family: "Noto Sans Devanagari", sample: "अ आ इ क" },
  { family: "Noto Sans Telugu", sample: "అ ఆ ఇ క" },
  { family: "Noto Sans Tamil", sample: "அ ஆ இ க" },
  { family: "Baloo 2", sample: "अ आ Aa" },
];

/** The settings Beginner Mode's Text panel shows; its Reset restores only these. */
export const BEGINNER_TEXT_KEYS = ["fontFamily", "fontSize", "textColor", "highlightWords", "highlightColor"] as const;

/** Beginner Mode presets (unchanged set). */
export const STYLE_PRESETS: { id: string; name: string; style: PresetStyle }[] = [
  { id: "gold", name: "Royal Gold", style: { fontFamily: "Montserrat", fontWeight: 800, textColor: "#FFFFFF", highlightColor: "#F5D27A", background: "none", animation: "pop", textCase: "none", effect: "none", strokeWidth: 2 } },
  { id: "bold", name: "Bold Reel", style: { fontFamily: "Anton", fontWeight: 400, textColor: "#FFFFFF", highlightColor: "#FFE066", textCase: "upper", animation: "bounce", fontSize: 56, strokeWidth: 3 } },
  { id: "clean", name: "Clean Box", style: { fontFamily: "Manrope", textColor: "#FFFFFF", highlightColor: "#00E5FF", background: "box", animation: "fade", fontWeight: 600, strokeWidth: 0, shadow: false, effect: "none" } },
  { id: "cinema", name: "Cinema", style: { fontFamily: "Playfair Display", textColor: "#F5F0E6", highlightColor: "#F5D27A", animation: "fade", fontWeight: 600, fontSize: 38, highlightWords: false, italic: true, strokeWidth: 0 } },
  { id: "neon", name: "Neon Pop", style: { fontFamily: "Bebas Neue", fontWeight: 400, textColor: "#FFFFFF", highlightColor: "#FF4D8D", effect: "neon", textCase: "upper", letterSpacing: 4, strokeWidth: 0, animation: "pop", fontSize: 58 } },
  { id: "karaoke", name: "Karaoke", style: { fontFamily: "Poppins", fontWeight: 800, textColor: "#FFFFFF", highlightColor: "#7CFF6B", highlightWords: true, background: "pill", backgroundOpacity: 70, strokeWidth: 0, animation: "slide-up" } },
  { id: "vlog", name: "Handwritten Vlog", style: { fontFamily: "Caveat", fontWeight: 700, textColor: "#FFF6D5", highlightColor: "#F5D27A", fontSize: 54, strokeWidth: 0, shadow: true, animation: "fade", textCase: "none" } },
  { id: "news", name: "News Ticker", style: { fontFamily: "Roboto Condensed", fontWeight: 700, textColor: "#FFFFFF", highlightColor: "#FFE066", background: "box", backgroundColor: "#111111", backgroundOpacity: 85, textCase: "upper", strokeWidth: 0, shadow: false, animation: "slide-up", align: "left" } },
];

export interface CollectionPreset {
  id: string;
  name: string;
  group: string;
  /** Recommended placement; only applied when the user asks for it. */
  place: { x: number; y: number };
  style: PresetStyle;
}

const FULL: PresetStyle = {
  italic: false, underline: false, align: "center", highlightWords: true, strokeWidth: 0, strokeColor: "#000000",
  shadow: false, shadowColor: "#000000", shadowBlur: 30, background: "none", backgroundColor: "#000000",
  backgroundOpacity: 60, padding: 60, letterSpacing: 0, lineHeight: 120, textCase: "none", effect: "none",
  rotation: 0, boxWidth: 88, maxChars: 0, maxLines: 2, balance: true,
};

const p = (id: string, name: string, group: string, place: { x: number; y: number }, style: PresetStyle): CollectionPreset => ({
  id, name, group, place, style: { ...FULL, ...style },
});

/** Advanced Mode collection: complete, visually distinct styles per platform/content type. */
export const PRESET_COLLECTION: CollectionPreset[] = [
  p("yt-classic", "YouTube Classic", "YouTube", { x: 50, y: 86 }, { fontFamily: "Roboto", fontWeight: 500, fontSize: 40, textColor: "#FFFFFF", highlightColor: "#FFE066", highlightWords: false, background: "box", backgroundColor: "#000000", backgroundOpacity: 75, padding: 40, animation: "none" }),
  p("yt-creator", "Creator Bold", "YouTube", { x: 50, y: 82 }, { fontFamily: "Montserrat", fontWeight: 900, fontSize: 50, textColor: "#FFFFFF", highlightColor: "#F5D27A", strokeWidth: 3, shadow: true, animation: "pop" }),
  p("shorts-pop", "Shorts Punch", "YouTube Shorts", { x: 50, y: 62 }, { fontFamily: "Anton", fontWeight: 400, fontSize: 74, textColor: "#FFFFFF", highlightColor: "#FFE066", textCase: "upper", strokeWidth: 4, shadow: true, animation: "bounce", boxWidth: 80, maxLines: 2 }),
  p("reels-glow", "Reels Glow", "Instagram Reels", { x: 50, y: 70 }, { fontFamily: "Poppins", fontWeight: 800, fontSize: 60, textColor: "#FFFFFF", highlightColor: "#FF4D8D", effect: "glow", animation: "slide-up", boxWidth: 78 }),
  p("reels-pill", "Reels Pill", "Instagram Reels", { x: 50, y: 74 }, { fontFamily: "DM Sans", fontWeight: 700, fontSize: 52, textColor: "#111111", highlightColor: "#7A3EFF", background: "pill", backgroundColor: "#FFFFFF", backgroundOpacity: 95, padding: 70, animation: "pop" }),
  p("tiktok-stroke", "Viral Stroke", "TikTok-style", { x: 50, y: 58 }, { fontFamily: "Montserrat", fontWeight: 900, fontSize: 68, textColor: "#FFFFFF", highlightColor: "#00E5FF", textCase: "upper", strokeWidth: 5, strokeColor: "#000000", animation: "pop", boxWidth: 76, maxLines: 3 }),
  p("tiktok-karaoke", "Word Pop", "TikTok-style", { x: 50, y: 64 }, { fontFamily: "Lilita One", fontWeight: 400, fontSize: 70, textColor: "#FFFFFF", highlightColor: "#7CFF6B", strokeWidth: 3, shadow: true, rotation: -3, animation: "bounce", boxWidth: 74 }),
  p("edu-clear", "Classroom Clear", "Educational", { x: 50, y: 86 }, { fontFamily: "Lexend", fontWeight: 500, fontSize: 42, textColor: "#FFFFFF", highlightColor: "#FFE066", background: "box", backgroundColor: "#0B2545", backgroundOpacity: 85, padding: 50, lineHeight: 135, animation: "fade", maxChars: 42 }),
  p("podcast-lower", "Podcast Lower Third", "Podcast & interview", { x: 30, y: 84 }, { fontFamily: "Inter", fontWeight: 600, fontSize: 38, align: "left", textColor: "#F5F0E6", highlightColor: "#F5D27A", background: "box", backgroundColor: "#141414", backgroundOpacity: 80, padding: 50, boxWidth: 52, animation: "slide-up" }),
  p("podcast-quote", "Interview Quote", "Podcast & interview", { x: 50, y: 50 }, { fontFamily: "Libre Baskerville", fontWeight: 700, fontSize: 46, italic: true, textColor: "#FFFFFF", highlightColor: "#F5D27A", highlightWords: false, shadow: true, shadowBlur: 60, lineHeight: 140, animation: "fade", boxWidth: 70, maxLines: 3 }),
  p("gaming-arcade", "Arcade", "Gaming", { x: 50, y: 82 }, { fontFamily: "Press Start 2P", fontWeight: 400, fontSize: 30, textColor: "#7CFF6B", highlightColor: "#FF4D8D", effect: "retro", lineHeight: 160, animation: "typewriter", boxWidth: 84 }),
  p("gaming-esports", "Esports HUD", "Gaming", { x: 50, y: 84 }, { fontFamily: "Orbitron", fontWeight: 800, fontSize: 44, textColor: "#E6FBFF", highlightColor: "#00E5FF", textCase: "upper", letterSpacing: 6, effect: "neon", animation: "pop" }),
  p("cinema-subtle", "Film Subtitle", "Cinematic", { x: 50, y: 90 }, { fontFamily: "Cormorant Garamond", fontWeight: 600, fontSize: 40, textColor: "#F5F0E6", highlightColor: "#F5D27A", highlightWords: false, shadow: true, shadowBlur: 50, letterSpacing: 2, animation: "fade" }),
  p("cinema-trailer", "Trailer Title", "Cinematic", { x: 50, y: 50 }, { fontFamily: "Cinzel", fontWeight: 700, fontSize: 56, textColor: "#F5D27A", highlightColor: "#FFFFFF", textCase: "upper", letterSpacing: 12, effect: "glow", highlightWords: false, animation: "fade", boxWidth: 80 }),
  p("biz-clean", "Boardroom", "Business", { x: 50, y: 88 }, { fontFamily: "IBM Plex Sans", fontWeight: 500, fontSize: 36, textColor: "#FFFFFF", highlightColor: "#5EB1FF", background: "box", backgroundColor: "#1C2333", backgroundOpacity: 90, padding: 50, animation: "fade", highlightWords: false }),
  p("news-ticker", "Breaking Ticker", "News & documentary", { x: 50, y: 88 }, { fontFamily: "Oswald", fontWeight: 600, fontSize: 40, align: "left", textColor: "#FFFFFF", highlightColor: "#FFE066", textCase: "upper", background: "box", backgroundColor: "#B3001B", backgroundOpacity: 92, padding: 50, boxWidth: 92, animation: "slide-up", maxLines: 1 }),
  p("doc-serif", "Documentary", "News & documentary", { x: 50, y: 88 }, { fontFamily: "Noto Serif", fontWeight: 500, fontSize: 38, textColor: "#FFFFFF", highlightColor: "#F5D27A", highlightWords: false, shadow: true, animation: "fade" }),
  p("multi-noto", "Every Script", "Multilingual", { x: 50, y: 86 }, { fontFamily: "Noto Sans", fontWeight: 700, fontSize: 44, textColor: "#FFFFFF", highlightColor: "#F5D27A", strokeWidth: 2, shadow: true, lineHeight: 145, animation: "fade" }),
  p("multi-indic", "Indic Bold", "Multilingual", { x: 50, y: 84 }, { fontFamily: "Baloo 2", fontWeight: 800, fontSize: 50, textColor: "#FFF6D5", highlightColor: "#FF9F1C", background: "pill", backgroundColor: "#1A1200", backgroundOpacity: 75, lineHeight: 140, animation: "pop" }),
];

export function hexToRgba(hex: string, alpha: number) {
  const h = hex.replace("#", "");
  const n = Number.parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

/** Size relative to the frame's shorter side (the frame must be a size container). */
export const frameUnits = (px: number) => `calc(${px} / 1080 * 100cqmin)`;

export function defaultFontStack(family: string) {
  return `"${family}", "Noto Sans Devanagari", "Noto Sans Telugu", "Noto Sans Tamil", sans-serif`;
}

function effectShadows(s: CaptionStyle): string[] {
  switch (s.effect) {
    case "glow":
      return [`0 0 0.35em ${s.highlightColor}`];
    case "neon":
      return [`0 0 0.08em ${s.textColor}`, `0 0 0.35em ${s.highlightColor}`, `0 0 0.8em ${s.highlightColor}`];
    case "retro":
      return [`0.07em 0.07em 0 ${s.highlightColor}`];
    default:
      return [];
  }
}

const CASE_CSS: Record<CaptionCase, CSSProperties["textTransform"]> = {
  none: "none",
  upper: "uppercase",
  lower: "lowercase",
  title: "capitalize",
};

/** Inline CSS for caption text. User-chosen colours are runtime values, not design tokens. */
export function captionTextCss(s: CaptionStyle, fontStack = defaultFontStack(s.fontFamily)): CSSProperties {
  const shadows = [...effectShadows(s)];
  if (s.shadow) shadows.push(`0 0.06em ${s.shadowBlur / 100}em ${hexToRgba(s.shadowColor, 0.85)}`);
  const pad = (s.padding ?? 60) / 100;
  return {
    fontFamily: fontStack,
    fontSize: frameUnits(s.fontSize),
    fontWeight: s.fontWeight,
    fontStyle: s.italic ? "italic" : "normal",
    textDecoration: s.underline ? "underline" : undefined,
    textUnderlineOffset: s.underline ? "0.15em" : undefined,
    color: s.textColor,
    textAlign: s.align,
    textAlignLast: s.align === "justify" ? "center" : undefined,
    letterSpacing: `${s.letterSpacing / 100}em`,
    lineHeight: s.lineHeight / 100,
    textTransform: CASE_CSS[s.textCase ?? "none"],
    WebkitTextStroke: s.strokeWidth ? `${frameUnits(s.strokeWidth * 2)} ${s.strokeColor}` : undefined,
    paintOrder: "stroke fill",
    textShadow: shadows.length ? shadows.join(", ") : undefined,
    backgroundColor: s.background === "none" ? undefined : hexToRgba(s.backgroundColor, s.backgroundOpacity / 100),
    borderRadius: s.background === "pill" ? "999px" : s.background === "box" ? "0.18em" : undefined,
    padding: s.background === "none" ? undefined : `${pad / 4}em ${pad}em`,
    maxWidth: s.maxChars ? `${s.maxChars}ch` : undefined,
    textWrap: s.balance === false ? "wrap" : "balance",
    boxDecorationBreak: "clone",
    WebkitBoxDecorationBreak: "clone",
    whiteSpace: "pre-wrap",
    overflowWrap: "break-word",
  };
}
