import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { CaptionSettings } from "@/lib/caption-settings";
import { toSRT, toVTT, type Cue } from "@/lib/subtitles";

function download(filename: string, content: string, mime: string) {
  const url = URL.createObjectURL(new Blob([content], { type: mime }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

interface ExportActionsProps {
  cues: Cue[];
  settings: CaptionSettings;
  baseName: string;
}

/** Builds SRT/VTT in the browser from exactly what is in the subtitle list. */
export function ExportActions({ cues, settings, baseName }: ExportActionsProps) {
  const sorted = [...cues].filter((c) => c.text.trim()).sort((a, b) => a.start - b.start);
  const opts = {
    speakers: settings.speakerLabels,
    maxChars: settings.maxCharsPerLine,
    maxLines: settings.maxLines,
  };
  const disabled = sorted.length === 0;
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Button
        variant="gold"
        size="lg"
        disabled={disabled}
        onClick={() => download(`${baseName}.srt`, toSRT(sorted, opts), "application/x-subrip")}
      >
        <Download /> Export SRT
      </Button>
      <Button
        variant="goldOutline"
        size="lg"
        disabled={disabled}
        onClick={() => download(`${baseName}.vtt`, toVTT(sorted, opts), "text/vtt")}
      >
        <Download /> Export VTT
      </Button>
    </div>
  );
}
