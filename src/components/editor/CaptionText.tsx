import { ANIMATION_CLASS, captionTextCss, type CaptionStyle } from "@/lib/caption-style";
import { cn } from "@/lib/utils";

interface CaptionTextProps {
  style: CaptionStyle;
  text: string;
  activeWord: number;
  /** Changes when a new cue starts so the entry animation replays. */
  cueKey: number | string;
  fontStack?: string;
  className?: string;
}

/** Caption text with optional word-by-word highlighting. */
export function CaptionText({ style, text, activeWord, cueKey, fontStack, className }: CaptionTextProps) {
  const words = text.split(" ");
  return (
    <p key={cueKey} className={cn("m-0", ANIMATION_CLASS[style.animation], className)} style={captionTextCss(style, fontStack)}>
      {words.map((w, i) => (
        <span
          key={i}
          style={{
            color: style.highlightWords && i === activeWord ? style.highlightColor : undefined,
            transition: "color 120ms",
          }}
        >
          {w}
          {i < words.length - 1 ? " " : ""}
        </span>
      ))}
    </p>
  );
}
