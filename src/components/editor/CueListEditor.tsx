import { ArrowDown, ArrowUp, Play, Plus, RotateCcw, Trash2 } from "lucide-react";

import { TimeField } from "@/components/common/TimeField";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { hasOverride, type EditorCue } from "@/lib/editor-doc";
import type { Cue } from "@/lib/subtitles";
import { cn } from "@/lib/utils";

interface CueListEditorProps {
  cues: EditorCue[];
  selectedId: number | null;
  /** Ids of lines on screen at the playhead. */
  liveIds: Set<number>;
  onSelect: (cue: EditorCue) => void;
  onPlayFrom: (cue: EditorCue) => void;
  onChange: (id: number, patch: Partial<Omit<Cue, "id">>, key: string | null) => void;
  onAddAfter: (id: number | null) => void;
  onRemove: (id: number) => void;
  onLayer: (id: number, delta: 1 | -1) => void;
  onResetStyle: (id: number) => void;
  /** Beginner Mode: hide per-line style and layer controls (Advanced-only). */
  simple?: boolean;
}

export function CueListEditor({
  cues,
  selectedId,
  liveIds,
  onSelect,
  onPlayFrom,
  onChange,
  onAddAfter,
  onRemove,
  onLayer,
  onResetStyle,
  simple = false,
}: CueListEditorProps) {
  if (cues.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border p-10 text-center">
        <p className="text-sm text-muted-foreground">No caption lines yet.</p>
        <Button variant="goldOutline" size="sm" className="mt-4" onClick={() => onAddAfter(null)}>
          <Plus /> Add a line
        </Button>
      </div>
    );
  }

  return (
    <ol className="space-y-2.5" aria-label="Caption lines">
      {cues.map((cue, i) => {
        const selected = cue.id === selectedId;
        const badTiming = cue.end <= cue.start;
        const n = i + 1;
        return (
          <li
            key={cue.id}
            onFocusCapture={() => !selected && onSelect(cue)}
            className={cn(
              "rounded-xl border bg-surface p-3 transition-colors",
              selected ? "border-gold/60 shadow-gold" : "border-border",
            )}
          >
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onSelect(cue)}
                className={cn(
                  "flex items-center gap-1.5 rounded px-1 font-mono text-xs",
                  selected ? "text-gold" : "text-muted-foreground hover:text-foreground",
                )}
                aria-label={`Select line ${n}`}
              >
                {String(n).padStart(2, "0")}
                {liveIds.has(cue.id) && <span className="size-1.5 rounded-full bg-gold" aria-label="on screen" />}
              </button>
              <div className="ml-auto flex items-center">
                <Button variant="ghost" size="icon" className="size-8" onClick={() => onPlayFrom(cue)} aria-label={`Play from line ${n}`}>
                  <Play />
                </Button>
                <Button variant="ghost" size="icon" className="size-8" onClick={() => onAddAfter(cue.id)} aria-label={`Add line after ${n}`}>
                  <Plus />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-8 hover:text-destructive"
                  onClick={() => onRemove(cue.id)}
                  aria-label={`Delete line ${n}`}
                >
                  <Trash2 />
                </Button>
              </div>
            </div>

            <div className="mt-2 grid grid-cols-[1fr_auto_1fr] items-start gap-1.5">
              <TimeField label={`Line ${n} start time`} value={cue.start} onCommit={(ms) => onChange(cue.id, { start: ms }, null)} />
              <span className="pt-1.5 text-xs text-muted-foreground" aria-hidden="true">
                →
              </span>
              <TimeField label={`Line ${n} end time`} value={cue.end} onCommit={(ms) => onChange(cue.id, { end: ms }, null)} />
            </div>
            <Textarea
              aria-label={`Line ${n} text`}
              value={cue.text}
              onChange={(e) => onChange(cue.id, { text: e.target.value }, `text:${cue.id}`)}
              rows={2}
              className="mt-2 min-h-14 resize-y bg-background text-sm"
            />

            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px]">
              {badTiming && <span className="text-destructive">End time must be after start time</span>}
              {!simple && hasOverride(cue) && (
                <span className="flex items-center gap-1 text-gold">
                  Own style
                  <button
                    type="button"
                    onClick={() => onResetStyle(cue.id)}
                    className="inline-flex items-center gap-1 rounded px-1 text-muted-foreground hover:text-foreground"
                  >
                    <RotateCcw className="size-3" /> Match all lines
                  </button>
                </span>
              )}
              {!simple && selected && (
                <span className="ml-auto flex items-center gap-1 text-muted-foreground">
                  Layer {cue.layer ?? 0}
                  <Button variant="ghost" size="icon" className="size-6" onClick={() => onLayer(cue.id, 1)} aria-label="Bring line forward">
                    <ArrowUp className="size-3" />
                  </Button>
                  <Button variant="ghost" size="icon" className="size-6" onClick={() => onLayer(cue.id, -1)} aria-label="Send line backward">
                    <ArrowDown className="size-3" />
                  </Button>
                </span>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
