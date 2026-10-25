import { AlertTriangle, Info, Loader2, RotateCcw, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { GenerateStatus } from "./use-caption-studio";

interface GenerateActionProps {
  status: GenerateStatus;
  canGenerate: boolean;
  missingHint: string;
  onGenerate: () => void;
  onCancel: () => void;
}

export function GenerateAction({ status, canGenerate, missingHint, onGenerate, onCancel }: GenerateActionProps) {
  const loading = status.state === "loading";
  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <Button
          variant="gold"
          size="lg"
          className="flex-1"
          disabled={!canGenerate || loading}
          aria-busy={loading}
          onClick={onGenerate}
        >
          {loading ? <Loader2 className="animate-spin" /> : <Sparkles />}
          {loading ? "Generating captions…" : "Generate Captions"}
        </Button>
        {loading && (
          <Button variant="subtle" size="lg" onClick={onCancel} aria-label="Cancel generation">
            <X />
          </Button>
        )}
      </div>

      <div aria-live="polite" className="space-y-3">
        {!canGenerate && !loading && <p className="text-xs text-muted-foreground">{missingHint}</p>}

        {status.state === "error" && status.kind === "not-connected" && (
          <div role="status" className="flex items-start gap-3 rounded-xl border border-gold/30 bg-gold/5 px-4 py-3 text-sm">
            <Info className="mt-0.5 size-4 shrink-0 text-gold" />
            <div className="space-y-1">
              <p className="font-medium text-foreground">Caption generation isn't connected yet</p>
              <p className="text-muted-foreground">
                Nothing was uploaded or transcribed. The subtitles on the right are still the demo captions.
              </p>
            </div>
          </div>
        )}

        {status.state === "error" && status.kind === "failed" && (
          <div role="alert" className="flex items-start gap-3 rounded-xl border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm">
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-destructive" />
            <div className="flex-1 space-y-2">
              <p className="font-medium text-foreground">Couldn't generate captions</p>
              <p className="text-muted-foreground">{status.message}</p>
              <Button variant="subtle" size="sm" onClick={onGenerate}>
                <RotateCcw /> Try again
              </Button>
            </div>
          </div>
        )}

        {status.state === "success" && (
          <p role="status" className="text-sm text-success">
            Captions generated. Review and edit them on the right.
          </p>
        )}
      </div>
    </div>
  );
}
