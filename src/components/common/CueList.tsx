import { formatTimestamp, type Cue } from "@/lib/subtitles";
import { cn } from "@/lib/utils";

interface CueListProps {
  cues: Cue[];
  /** Highlights the line being spoken. */
  activeId?: number | null;
  /** When set, each line becomes a button (e.g. to jump the video to that line). */
  onSelect?: (cue: Cue) => void;
}

export function CueList({ cues, activeId, onSelect }: CueListProps) {
  return (
    <ol className="divide-y divide-border/70 overflow-hidden rounded-xl border border-border bg-surface">
      {cues.map((c) => {
        const body = (
          <>
            <span className="font-mono text-xs text-gold">
              {formatTimestamp(c.start, ".")} → {formatTimestamp(c.end, ".")}
            </span>
            <span className="text-sm text-foreground">{c.text}</span>
          </>
        );
        const rowClass = cn(
          "grid gap-1 px-4 py-3 sm:grid-cols-[auto_1fr] sm:gap-4",
          activeId === c.id && "bg-gold/10",
        );
        return (
          <li key={c.id} aria-current={activeId === c.id ? "true" : undefined}>
            {onSelect ? (
              <button
                type="button"
                onClick={() => onSelect(c)}
                className={cn(rowClass, "w-full text-left transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring")}
              >
                {body}
              </button>
            ) : (
              <div className={rowClass}>{body}</div>
            )}
          </li>
        );
      })}
    </ol>
  );
}
