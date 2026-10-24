import type { CSSProperties } from "react";
import previewFrame from "@/assets/preview-frame.jpg";
import { ANIMATION_CLASS, getFont, type CaptionStyle } from "@/lib/caption-style";
import { cn } from "@/lib/utils";

interface CaptionPreviewProps {
  style: CaptionStyle;
  text: string;
  activeWord: number;
  /** Changes whenever a new cue starts so the entry animation replays. */
  cueKey: number | string;
  aspect?: "16/9" | "9/16";
  className?: string;
}

function hexToRgba(hex: string, alpha: number) {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

const POSITION_CLASS = {
  top: "items-start pt-[8%]",
  middle: "items-center",
  bottom: "items-end pb-[8%]",
} as const;

/**
 * Visual preview of caption styling over a sample frame.
 * User-chosen colours/sizes are applied inline because they are runtime values,
 * not design tokens.
 */
export function CaptionPreview({ style, text, activeWord, cueKey, aspect = "16/9", className }: CaptionPreviewProps) {
  const font = getFont(style.fontId);
  const words = text.split(" ");
  // Scale reference px (1080p) to preview width via container query units.
  const fontSize = `calc(${style.fontSize} / 1080 * 100cqh)`;

  const textStyle: CSSProperties = {
    fontFamily: font.family,
    fontSize,
    fontWeight: style.fontWeight,
    color: style.textColor,
    letterSpacing: `${style.letterSpacing / 100}em`,
    textTransform: style.uppercase ? "uppercase" : "none",
    WebkitTextStroke: style.strokeWidth ? `${style.strokeWidth * 0.5}px ${style.strokeColor}` : undefined,
    paintOrder: "stroke fill",
    textShadow: style.shadow ? "0 2px 12px rgba(0,0,0,0.75)" : undefined,
    backgroundColor:
      style.background === "none" ? undefined : hexToRgba(style.backgroundColor, style.backgroundOpacity / 100),
    borderRadius: style.background === "pill" ? "999px" : style.background === "box" ? "8px" : undefined,
    padding: style.background === "none" ? undefined : "0.15em 0.6em",
    transform: `translate(${style.offsetX}%, ${style.offsetY}%)`,
    lineHeight: 1.2,
  };

  return (
    <div
      className={cn(
        "relative w-full overflow-hidden rounded-xl border border-border bg-background [container-type:size]",
        aspect === "16/9" ? "aspect-video" : "mx-auto aspect-[9/16] max-h-[640px]",
        className,
      )}
    >
      <img
        src={previewFrame}
        alt="Sample video frame"
        width={1280}
        height={720}
        className="absolute inset-0 size-full object-cover"
      />
      <div className={cn("absolute inset-0 flex justify-center px-[6%]", POSITION_CLASS[style.position])}>
        <p key={cueKey} className={cn("max-w-full text-center", ANIMATION_CLASS[style.animation])} style={textStyle}>
          {words.map((w, i) => (
            <span
              key={i}
              style={
                style.highlightWords && i === activeWord
                  ? { color: style.highlightColor, transition: "color 120ms" }
                  : { transition: "color 120ms" }
              }
            >
              {w}
              {i < words.length - 1 ? " " : ""}
            </span>
          ))}
        </p>
      </div>
    </div>
  );
}
