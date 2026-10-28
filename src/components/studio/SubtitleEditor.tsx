import { Play, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { CaptionSettings } from "@/lib/caption-settings";
import { TimeField } from "@/components/common/TimeField";
import { fitCaption, type Cue } from "@/lib/subtitles";
import { cn } from "@/lib/utils";

interface SubtitleEditorProps {
  cues: Cue[];
  settings: CaptionSettings;
  activeId: number | null;
  onChange: (id: number, patch: Partial<Omit<Cue, "id">>) => void;
  onRemove: (id: number) => void;
  onAddAfter: (id: number | null) => void;
  onSeek: (cue: Cue) => void;
}

export function SubtitleEditor({ cues, settings, activeId, onChange, onRemove, onAddAfter, onSeek }: SubtitleEditorProps) {
  if (cues.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border p-10 text-center">
        <p className="text-sm text-muted-foreground">No captions yet.</p>
        <Button variant="goldOutline" size="sm" className="mt-4" onClick={() => onAddAfter(null)}>
          <Plus /> Add a caption
        </Button>
      </div>
    );
  }

  return (
    <ol className="space-y-3" aria-label="Subtitle list">
      {cues.map((cue, i) => {
        const fit = fitCaption(cue.text, settings.maxCharsPerLine, settings.maxLines);
        const longest = fit.lines.reduce((m, l) => Math.max(m, l.length), 0);
        const badTiming = cue.end <= cue.start;
        const prev = cues[i - 1];
        const overlaps = prev ? cue.start < prev.end : false;
        const active = cue.id === activeId;
        return (
          <li
            key={cue.id}
            className={cn(
              "rounded-xl border bg-surface p-3 transition-colors sm:p-4",
              active ? "border-gold/60 shadow-gold" : "border-border",
            )}
          >
            <div className="flex flex-wrap items-center gap-2">
              <span className="w-7 font-mono text-xs text-muted-foreground" aria-hidden="true">
                {String(i + 1).padStart(2, "0")}
              </span>
              {settings.showTimestamps && (
                <div className="grid flex-1 grid-cols-[1fr_auto_1fr] items-start gap-1.5 sm:max-w-xs">
                  <TimeField
                    label={`Caption ${i + 1} start time`}
                    value={cue.start}
                    onCommit={(ms) => onChange(cue.id, { start: ms })}
                  />
                  <span className="pt-1.5 text-xs text-muted-foreground" aria-hidden="true">
                    →
                  </span>
                  <TimeField
                    label={`Caption ${i + 1} end time`}
                    value={cue.end}
                    onCommit={(ms) => onChange(cue.id, { end: ms })}
                  />
                </div>
              )}
              <div className="ml-auto flex items-center gap-1">
                <Button variant="ghost" size="icon" className="size-8" onClick={() => onSeek(cue)} aria-label={`Preview caption ${i + 1}`}>
                  <Play />
                </Button>
                <Button variant="ghost" size="icon" className="size-8" onClick={() => onAddAfter(cue.id)} aria-label={`Add caption after ${i + 1}`}>
                  <Plus />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-8 hover:text-destructive"
                  onClick={() => onRemove(cue.id)}
                  aria-label={`Delete caption ${i + 1}`}
                >
                  <Trash2 />
                </Button>
              </div>
            </div>

            <div className="mt-3 grid gap-2 sm:grid-cols-[8rem_1fr]">
              {settings.speakerLabels && (
                <Input
                  aria-label={`Caption ${i + 1} speaker`}
                  placeholder="Speaker"
                  value={cue.speaker ?? ""}
                  onChange={(e) => onChange(cue.id, { speaker: e.target.value })}
                  className="h-9 bg-background text-sm"
                />
              )}
              <Textarea
                aria-label={`Caption ${i + 1} text`}
                value={cue.text}
                onChange={(e) => onChange(cue.id, { text: e.target.value })}
                rows={2}
                className={cn("min-h-16 resize-y bg-background text-sm", !settings.speakerLabels && "sm:col-span-2")}
              />
            </div>

            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px]">
              <span className={cn("font-mono", fit.overflow ? "text-destructive" : "text-muted-foreground")}>
                Longest line {longest}/{settings.maxCharsPerLine} · {fit.lines.length} line{fit.lines.length === 1 ? "" : "s"}
                {fit.overflow ? " — too long, consider splitting" : ""}
              </span>
              {badTiming && <span className="text-destructive">End time must be after start time</span>}
              {overlaps && !badTiming && <span className="text-gold">Overlaps the previous caption</span>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
