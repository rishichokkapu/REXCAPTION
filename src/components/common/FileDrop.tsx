import { FileCheck2, UploadCloud, X } from "lucide-react";
import { useId, useRef, useState, type DragEvent, type ReactNode } from "react";
import { cn } from "@/lib/utils";

interface FileDropProps {
  accept: string;
  hint: string;
  file: File | null;
  onFile: (file: File | null) => void;
  /** Accessible name for the picker, e.g. "Upload audio file". */
  label?: string;
  /** Extra file details shown under the file name. */
  meta?: ReactNode;
  error?: string | null;
}

/** Picks a local file only. Nothing is uploaded or processed. */
export function FileDrop({ accept, hint, file, onFile, label = "Choose a file", meta, error }: FileDropProps) {
  const inputId = useId();
  const errorId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const f = e.dataTransfer.files?.[0];
    if (f) onFile(f);
  };

  return (
    <div className="space-y-2">
      {file ? (
        <div className="flex items-start justify-between gap-3 rounded-xl border border-gold/30 bg-gold/5 px-4 py-3">
          <div className="flex min-w-0 items-start gap-3">
            <FileCheck2 className="mt-0.5 size-5 shrink-0 text-gold" />
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-foreground">{file.name}</p>
              <div className="text-xs text-muted-foreground">{meta}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              onFile(null);
              if (inputRef.current) inputRef.current.value = "";
            }}
            className="rounded-md p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label={`Remove ${file.name}`}
          >
            <X className="size-4" />
          </button>
        </div>
      ) : (
        <label
          htmlFor={inputId}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={cn(
            "flex cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border bg-surface px-6 py-10 text-center transition-colors hover:border-gold/50 focus-within:ring-2 focus-within:ring-ring",
            dragging && "border-gold bg-gold/5",
            error && "border-destructive/60",
          )}
        >
          <span className="grid size-12 place-items-center rounded-full border border-gold/30 bg-gold/10">
            <UploadCloud className="size-5 text-gold" />
          </span>
          <span className="text-sm font-medium text-foreground">
            Drag & drop here, or <span className="text-gold underline underline-offset-4">browse files</span>
          </span>
          <span className="text-xs text-muted-foreground">{hint}</span>
          <input
            ref={inputRef}
            id={inputId}
            type="file"
            accept={accept}
            aria-label={label}
            aria-describedby={error ? errorId : undefined}
            className="sr-only"
            onChange={(e) => {
              onFile(e.target.files?.[0] ?? null);
              e.target.value = "";
            }}
          />
        </label>
      )}
      {error && (
        <p id={errorId} role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
