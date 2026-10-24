import { Info } from "lucide-react";
import type { ReactNode } from "react";

export function NotConnectedNotice({ children }: { children?: ReactNode }) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-gold/25 bg-gold/5 px-4 py-3 text-sm text-muted-foreground">
      <Info className="mt-0.5 size-4 shrink-0 text-gold" />
      <p>
        {children ??
          "AI processing isn't connected yet. What you see on the right is a sample preview, not a real result."}
      </p>
    </div>
  );
}

export function SampleBadge({ label = "Sample preview" }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/30 bg-gold/10 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.18em] text-gold">
      <span className="size-1.5 rounded-full bg-gold" />
      {label}
    </span>
  );
}
