import { Pause, Play } from "lucide-react";
import { CaptionPreview } from "@/components/editor/CaptionPreview";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { DEFAULT_CAPTION_STYLE } from "@/lib/caption-style";
import { formatDuration, type Cue } from "@/lib/subtitles";

interface StudioPreviewProps {
  cue: Cue;
  active: boolean;
  activeWord: number;
  speakerLabels: boolean;
  playing: boolean;
  time: number;
  total: number;
  onPlayToggle: () => void;
  onSeek: (ms: number) => void;
}

/**
 * Player placeholder: a sample frame with a simulated clock that steps
 * through the subtitle list. It does not play the selected media file.
 */
export function StudioPreview({ cue, active, activeWord, speakerLabels, playing, time, total, onPlayToggle, onSeek }: StudioPreviewProps) {
  const text = active ? (speakerLabels && cue.speaker ? `${cue.speaker}: ${cue.text}` : cue.text) : "";
  return (
    <div className="space-y-3">
      <CaptionPreview
        style={{ ...DEFAULT_CAPTION_STYLE, fontSize: 38, animation: "fade" }}
        text={text}
        activeWord={speakerLabels && cue.speaker ? activeWord + 1 : activeWord}
        cueKey={active ? cue.id : "gap"}
      />
      <div className="flex items-center gap-3">
        <Button
          variant="subtle"
          size="icon"
          onClick={onPlayToggle}
          aria-label={playing ? "Pause demo preview" : "Play demo preview"}
          disabled={total === 0}
        >
          {playing ? <Pause /> : <Play />}
        </Button>
        <Slider
          value={[Math.min(time, total)]}
          max={Math.max(total, 1)}
          step={100}
          onValueChange={([v = 0]) => onSeek(v)}
          className="flex-1"
          aria-label="Preview timeline"
        />
        <span className="w-24 text-right font-mono text-xs text-muted-foreground" aria-live="off">
          {formatDuration(time)} / {formatDuration(total)}
        </span>
      </div>
    </div>
  );
}
