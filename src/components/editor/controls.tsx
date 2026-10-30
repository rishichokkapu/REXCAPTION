/** Small form controls shared by the Beginner and Advanced editor panels. */
import { Minus, Plus } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { COLOR_PRESETS, FONT_SIZE_RANGE } from "@/lib/caption-style";
import { clampFontSize } from "@/lib/editor-doc";
import { cn } from "@/lib/utils";

export function Control({ label, value, children }: { label: string; value?: string; children: ReactNode }) {
  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <Label className="text-xs uppercase tracking-wider text-muted-foreground">{label}</Label>
        {value && <span className="font-mono text-xs text-gold">{value}</span>}
      </div>
      {children}
    </div>
  );
}

export function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "rounded-lg border px-2 py-2 text-xs transition-colors",
        active ? "border-gold/70 bg-gold/10 text-gold" : "border-border bg-surface text-muted-foreground hover:text-foreground",
      )}
    >
      {children}
    </button>
  );
}

export function ToggleRow({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-border bg-surface px-4 py-3 text-sm">
      {label}
      <Switch checked={checked} onCheckedChange={onChange} />
    </label>
  );
}

/** User-selected colours are runtime values, so swatches use inline styles. */
export function ColorPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {COLOR_PRESETS.map((c) => (
        <button
          key={c}
          type="button"
          onClick={() => onChange(c)}
          aria-label={`Colour ${c}`}
          aria-pressed={value.toLowerCase() === c.toLowerCase()}
          className={cn(
            "size-8 rounded-full border-2 transition-transform hover:scale-110",
            value.toLowerCase() === c.toLowerCase() ? "border-gold" : "border-border",
          )}
          style={{ backgroundColor: c }}
        />
      ))}
      <label className="relative size-8 cursor-pointer overflow-hidden rounded-full border-2 border-dashed border-border" aria-label="Custom colour">
        <input type="color" value={value} onChange={(e) => onChange(e.target.value)} className="absolute inset-0 size-full cursor-pointer opacity-0" />
        <span className="grid size-full place-items-center text-xs text-muted-foreground">+</span>
      </label>
    </div>
  );
}

/** Advanced Mode's one numeric size control; the preview's corner handles edit the same value. */
export function SizeControl({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const [draft, setDraft] = useState(String(value));
  useEffect(() => setDraft(String(value)), [value]);
  const commit = () => {
    const n = Number(draft);
    if (Number.isFinite(n) && draft.trim() !== "") onChange(clampFontSize(n));
    else setDraft(String(value));
  };
  return (
    <Control label="Size">
      <div className="flex items-center gap-2">
        <Button variant="subtle" size="icon" onClick={() => onChange(clampFontSize(value - 2))} aria-label="Smaller">
          <Minus />
        </Button>
        <Input
          type="number"
          inputMode="numeric"
          aria-label="Caption size"
          min={FONT_SIZE_RANGE.min}
          max={FONT_SIZE_RANGE.max}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => e.key === "Enter" && commit()}
          className="h-9 w-20 bg-surface text-center font-mono"
        />
        <Button variant="subtle" size="icon" onClick={() => onChange(clampFontSize(value + 2))} aria-label="Bigger">
          <Plus />
        </Button>
        <span className="text-xs text-muted-foreground">
          {FONT_SIZE_RANGE.min}–{FONT_SIZE_RANGE.max}
        </span>
      </div>
    </Control>
  );
}

export function ScopeButton({
  active,
  disabled,
  onClick,
  children,
}: {
  active: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={active}
      className={cn(
        "rounded px-2.5 py-1 text-xs transition-colors disabled:opacity-40",
        active ? "bg-accent text-gold" : "text-muted-foreground hover:text-foreground",
      )}
    >
      {children}
    </button>
  );
}

export const POSITIONS = [
  { id: "top", label: "Top", y: 12 },
  { id: "middle", label: "Middle", y: 50 },
  { id: "bottom", label: "Bottom", y: 85 },
] as const;
