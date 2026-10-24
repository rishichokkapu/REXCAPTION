/** Caption styling model shared by the editor, previews and (later) the renderer. */

export type CaptionAnimation = "none" | "fade" | "pop" | "slide-up" | "bounce" | "typewriter";
export type CaptionPosition = "top" | "middle" | "bottom";
export type CaptionBackground = "none" | "box" | "pill";

export interface CaptionStyle {
  fontId: string;
  fontSize: number; // px at 1080p reference, scaled in preview
  textColor: string;
  highlightColor: string;
  strokeColor: string;
  strokeWidth: number;
  background: CaptionBackground;
  backgroundColor: string;
  backgroundOpacity: number; // 0-100
  animation: CaptionAnimation;
  position: CaptionPosition;
  offsetX: number; // -50..50 %
  offsetY: number; // -20..20 %
  highlightWords: boolean;
  uppercase: boolean;
  letterSpacing: number; // em * 100
  shadow: boolean;
  fontWeight: number;
}

export interface CaptionFont {
  id: string;
  name: string;
  family: string;
  category: "Display" | "Sans" | "Serif" | "Indic";
}

/** Fonts are loaded in src/routes/__root.tsx via Google Fonts. */
export const FONT_LIBRARY: CaptionFont[] = [
  { id: "montserrat", name: "Montserrat", family: "'Montserrat', sans-serif", category: "Sans" },
  { id: "bebas", name: "Bebas Neue", family: "'Bebas Neue', sans-serif", category: "Display" },
  { id: "anton", name: "Anton", family: "'Anton', sans-serif", category: "Display" },
  { id: "oswald", name: "Oswald", family: "'Oswald', sans-serif", category: "Display" },
  { id: "manrope", name: "Manrope", family: "'Manrope', sans-serif", category: "Sans" },
  { id: "playfair", name: "Playfair Display", family: "'Playfair Display', serif", category: "Serif" },
  { id: "instrument", name: "Instrument Serif", family: "'Instrument Serif', serif", category: "Serif" },
  { id: "noto-deva", name: "Noto Sans Devanagari", family: "'Noto Sans Devanagari', sans-serif", category: "Indic" },
  { id: "noto-telugu", name: "Noto Sans Telugu", family: "'Noto Sans Telugu', sans-serif", category: "Indic" },
  { id: "noto-tamil", name: "Noto Sans Tamil", family: "'Noto Sans Tamil', sans-serif", category: "Indic" },
  { id: "baloo", name: "Baloo 2", family: "'Baloo 2', sans-serif", category: "Indic" },
];

export const COLOR_PRESETS = ["#FFFFFF", "#F5D27A", "#FFE066", "#00E5FF", "#FF4D8D", "#7CFF6B", "#111111"];

export const ANIMATIONS: { id: CaptionAnimation; label: string }[] = [
  { id: "none", label: "None" },
  { id: "fade", label: "Fade" },
  { id: "pop", label: "Pop" },
  { id: "slide-up", label: "Slide up" },
  { id: "bounce", label: "Bounce" },
  { id: "typewriter", label: "Typewriter" },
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
  fontId: "montserrat",
  fontSize: 44,
  textColor: "#FFFFFF",
  highlightColor: "#F5D27A",
  strokeColor: "#000000",
  strokeWidth: 2,
  background: "none",
  backgroundColor: "#000000",
  backgroundOpacity: 55,
  animation: "pop",
  position: "bottom",
  offsetX: 0,
  offsetY: 0,
  highlightWords: true,
  uppercase: false,
  letterSpacing: 0,
  shadow: true,
  fontWeight: 800,
};

export const STYLE_PRESETS: { id: string; name: string; style: Partial<CaptionStyle> }[] = [
  { id: "gold", name: "Royal Gold", style: { fontId: "montserrat", textColor: "#FFFFFF", highlightColor: "#F5D27A", background: "none", animation: "pop", uppercase: false } },
  { id: "bold", name: "Bold Reel", style: { fontId: "anton", textColor: "#FFFFFF", highlightColor: "#FFE066", uppercase: true, animation: "bounce", fontSize: 52 } },
  { id: "clean", name: "Clean Box", style: { fontId: "manrope", textColor: "#FFFFFF", highlightColor: "#00E5FF", background: "box", animation: "fade", fontWeight: 600, strokeWidth: 0 } },
  { id: "cinema", name: "Cinema", style: { fontId: "playfair", textColor: "#F5F0E6", highlightColor: "#F5D27A", animation: "fade", fontWeight: 600, fontSize: 38, highlightWords: false } },
];

export function getFont(id: string): CaptionFont {
  return FONT_LIBRARY.find((f) => f.id === id) ?? FONT_LIBRARY[0]!;
}
