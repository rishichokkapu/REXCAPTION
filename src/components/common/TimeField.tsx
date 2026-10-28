import { useEffect, useId, useState } from "react";
import { Input } from "@/components/ui/input";
import { formatTimestamp, parseTimestamp } from "@/lib/subtitles";
import { cn } from "@/lib/utils";

/** Timestamp input that commits on blur/Enter and flags invalid entries. */
export function TimeField({ label, value, onCommit }: { label: string; value: number; onCommit: (ms: number) => void }) {
  const [draft, setDraft] = useState(formatTimestamp(value, "."));
  const [invalid, setInvalid] = useState(false);
  const errorId = useId();

  useEffect(() => {
    setDraft(formatTimestamp(value, "."));
    setInvalid(false);
  }, [value]);

  const commit = () => {
    const ms = parseTimestamp(draft);
    if (ms === null) {
      setInvalid(true);
      return;
    }
    setInvalid(false);
    if (ms !== value) onCommit(ms);
  };

  return (
    <div className="min-w-0">
      <Input
        aria-label={label}
        aria-invalid={invalid}
        aria-describedby={invalid ? errorId : undefined}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => e.key === "Enter" && commit()}
        inputMode="decimal"
        className={cn(
          "h-8 w-full bg-background px-2 font-mono text-xs text-gold",
          invalid && "border-destructive focus-visible:ring-destructive",
        )}
      />
      {invalid && (
        <p id={errorId} className="mt-1 text-[11px] text-destructive">
          Use 00:00:02.800
        </p>
      )}
    </div>
  );
}
