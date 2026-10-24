import { formatTimestamp, type Cue } from "@/lib/subtitles";

export function CueList({ cues }: { cues: Cue[] }) {
  return (
    <ol className="divide-y divide-border/70 overflow-hidden rounded-xl border border-border bg-surface">
      {cues.map((c) => (
        <li key={c.id} className="grid gap-1 px-4 py-3 sm:grid-cols-[auto_1fr] sm:gap-4">
          <span className="font-mono text-xs text-gold">
            {formatTimestamp(c.start, ".")} → {formatTimestamp(c.end, ".")}
          </span>
          <span className="text-sm text-foreground">{c.text}</span>
        </li>
      ))}
    </ol>
  );
}
