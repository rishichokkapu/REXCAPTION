import { useMemo } from "react";
import { BCP47, detectScript, isRtl, segmentWords } from "@/lib/caption-layout";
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
  ref?: React.Ref<HTMLParagraphElement>;
}

/**
 * Caption text with optional word-by-word highlighting. Every character of
 * `text` is rendered as-is; `lang`/`dir` let the browser shape and break
 * lines correctly for the detected script.
 */
export function CaptionText({ style, text, activeWord, cueKey, fontStack, className, ref }: CaptionTextProps) {
  const { segments, lang, rtl } = useMemo(() => {
    const script = detectScript(text);
    const lang = BCP47[script];
    let n = -1;
    const segments = segmentWords(text, lang).map((s) => ({ ...s, index: s.word ? ++n : -1 }));
    return { segments, lang, rtl: isRtl(script) };
  }, [text]);

  return (
    <p
      key={cueKey}
      ref={ref}
      lang={lang}
      dir={rtl ? "rtl" : "ltr"}
      className={cn("m-0", ANIMATION_CLASS[style.animation], className)}
      style={{ ...captionTextCss(style, fontStack), wordBreak: lang === "ko" ? "keep-all" : undefined }}
    >
      {segments.map((s, i) =>
        s.word ? (
          <span
            key={i}
            style={{
              color: style.highlightWords && s.index === activeWord ? style.highlightColor : undefined,
              transition: "color 120ms",
            }}
          >
            {s.text}
          </span>
        ) : (
          <span key={i}>{s.text}</span>
        ),
      )}
    </p>
  );
}
