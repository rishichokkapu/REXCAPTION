/** Caption styling model shared by the editor, previews and (later) the renderer. */
import type { CSSProperties } from "react";

export type CaptionAnimation = "none" | "fade" | "pop" | "slide-up" | "bounce" | "typewriter";
export type CaptionEffect = "none" | "glow" | "neon" | "retro";
export type CaptionBackground = "none" | "box" | "pill";
export type CaptionAlign = "left" | "center" | "right";

export interface CaptionStyle {
  /** Google Fonts family name, e.g. "Montserrat". */
  fontFamily: string;
  /** Pixel size at a 1080px reference frame; previews scale it to fit. */
  fontSize: number;
  fontWeight: number;
  italic: boolean;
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
  letterSpacing: number; // em * 100
  lineHeight: number; // multiplier * 100
  uppercase: boolean;
  animation: CaptionAnimation;
  effect: CaptionEffect;
  /** Caption centre as % of frame width (0-100). */
  x: number;
  /** Caption centre as % of frame height (0-100). */
  y: number;
  /** Maximum caption width as % of frame width before wrapping. */
  boxWidth: number;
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
  letterSpacing: 0,
  lineHeight: 120,
  uppercase: false,
  animation: "pop",
  effect: "none",
  x: 50,
  y: 85,
  boxWidth: 88,
};

/** Keys a preset may set. Position is never part of a preset, so captions stay where users put them. */
export type PresetStyle = Partial<Omit<CaptionStyle, "x" | "y">>;

export const STYLE_PRESETS: { id: string; name: string; style: PresetStyle }[] = [
  { id: "gold", name: "Royal Gold", style: { fontFamily: "Montserrat", fontWeight: 800, textColor: "#FFFFFF", highlightColor: "#F5D27A", background: "none", animation: "pop", uppercase: false, effect: "none", strokeWidth: 2 } },
  { id: "bold", name: "Bold Reel", style: { fontFamily: "Anton", fontWeight: 400, textColor: "#FFFFFF", highlightColor: "#FFE066", uppercase: true, animation: "bounce", fontSize: 56, strokeWidth: 3 } },
  { id: "clean", name: "Clean Box", style: { fontFamily: "Manrope", textColor: "#FFFFFF", highlightColor: "#00E5FF", background: "box", animation: "fade", fontWeight: 600, strokeWidth: 0, shadow: false, effect: "none" } },
  { id: "cinema", name: "Cinema", style: { fontFamily: "Playfair Display", textColor: "#F5F0E6", highlightColor: "#F5D27A", animation: "fade", fontWeight: 600, fontSize: 38, highlightWords: false, italic: true, strokeWidth: 0 } },
  { id: "neon", name: "Neon Pop", style: { fontFamily: "Bebas Neue", fontWeight: 400, textColor: "#FFFFFF", highlightColor: "#FF4D8D", effect: "neon", uppercase: true, letterSpacing: 4, strokeWidth: 0, animation: "pop", fontSize: 58 } },
  { id: "karaoke", name: "Karaoke", style: { fontFamily: "Poppins", fontWeight: 800, textColor: "#FFFFFF", highlightColor: "#7CFF6B", highlightWords: true, background: "pill", backgroundOpacity: 70, strokeWidth: 0, animation: "slide-up" } },
  { id: "vlog", name: "Handwritten Vlog", style: { fontFamily: "Caveat", fontWeight: 700, textColor: "#FFF6D5", highlightColor: "#F5D27A", fontSize: 54, strokeWidth: 0, shadow: true, animation: "fade", uppercase: false } },
  { id: "news", name: "News Ticker", style: { fontFamily: "Roboto Condensed", fontWeight: 700, textColor: "#FFFFFF", highlightColor: "#FFE066", background: "box", backgroundColor: "#111111", backgroundOpacity: 85, uppercase: true, strokeWidth: 0, shadow: false, animation: "slide-up", align: "left" } },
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

/** Inline CSS for caption text. User-chosen colours are runtime values, not design tokens. */
export function captionTextCss(s: CaptionStyle, fontStack = defaultFontStack(s.fontFamily)): CSSProperties {
  const shadows = [...effectShadows(s)];
  if (s.shadow) shadows.push(`0 0.06em ${s.shadowBlur / 100}em ${hexToRgba(s.shadowColor, 0.85)}`);
  return {
    fontFamily: fontStack,
    fontSize: frameUnits(s.fontSize),
    fontWeight: s.fontWeight,
    fontStyle: s.italic ? "italic" : "normal",
    color: s.textColor,
    textAlign: s.align,
    letterSpacing: `${s.letterSpacing / 100}em`,
    lineHeight: s.lineHeight / 100,
    textTransform: s.uppercase ? "uppercase" : "none",
    WebkitTextStroke: s.strokeWidth ? `${frameUnits(s.strokeWidth * 2)} ${s.strokeColor}` : undefined,
    paintOrder: "stroke fill",
    textShadow: shadows.length ? shadows.join(", ") : undefined,
    backgroundColor: s.background === "none" ? undefined : hexToRgba(s.backgroundColor, s.backgroundOpacity / 100),
    borderRadius: s.background === "pill" ? "999px" : s.background === "box" ? "0.18em" : undefined,
    padding: s.background === "none" ? undefined : "0.15em 0.6em",
    boxDecorationBreak: "clone",
    WebkitBoxDecorationBreak: "clone",
    whiteSpace: "pre-wrap",
    overflowWrap: "break-word",
  };
}
