import previewFrame from "@/assets/preview-frame.jpg";
import { CaptionText } from "@/components/editor/CaptionText";
import { FALLBACK_FONT, detectScript } from "@/lib/caption-layout";
import type { CaptionStyle } from "@/lib/caption-style";
import { fontStack } from "@/lib/fonts/catalog";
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

/** Read-only caption preview over a sample frame (home page, studio, Beginner editor). */
export function CaptionPreview({ style, text, activeWord, cueKey, aspect = "16/9", className }: CaptionPreviewProps) {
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
      {text && (
        <div
          className="absolute"
          style={{
            left: `${style.x}%`,
            top: `${style.y}%`,
            width: "max-content",
            maxWidth: `${style.boxWidth}%`,
            transform: `translate(-50%, -50%) rotate(${style.rotation ?? 0}deg)`,
          }}
        >
          <CaptionText
            style={style}
            text={text}
            activeWord={activeWord}
            cueKey={cueKey}
            fontStack={fontStack(style.fontFamily, FALLBACK_FONT[detectScript(text)])}
          />
        </div>
      )}
    </div>
  );
}
