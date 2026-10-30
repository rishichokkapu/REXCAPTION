/** Beginner Mode: the original simple controls only. New features belong in AdvancedControls. */
import { RotateCcw } from "lucide-react";
import { useEffect } from "react";

import { Panel } from "@/components/common/Panel";
import { Chip, ColorPicker, Control, POSITIONS, ToggleRow } from "@/components/editor/controls";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import {
  ANIMATIONS,
  BEGINNER_FONTS,
  FONT_SIZE_RANGE,
  STYLE_PRESETS,
  defaultFontStack,
  type CaptionStyle,
  type PresetStyle,
} from "@/lib/caption-style";
import { getFontEntry } from "@/lib/fonts/catalog";
import { loadFont } from "@/lib/fonts/font-loader";
import { cn } from "@/lib/utils";

interface BeginnerControlsProps {
  /** The all-lines style. */
  style: CaptionStyle;
  /** `key` merges continuous edits (sliders) into one undo step. */
  onPatch: (patch: Partial<CaptionStyle>, key?: string) => void;
  onPreset: (preset: PresetStyle) => void;
  onReset: () => void;
  /** Lines that keep their own look from Advanced Mode. */
  ownStyleCount: number;
}

export function BeginnerControls({ style, onPatch, onPreset, onReset, ownStyleCount }: BeginnerControlsProps) {
  useEffect(() => {
    BEGINNER_FONTS.forEach((f) => {
      const entry = getFontEntry(f.family);
      if (entry) void loadFont(entry, "preview", f.sample);
    });
  }, []);

  const inGrid = BEGINNER_FONTS.some((f) => f.family === style.fontFamily);

  return (
    <div className="space-y-4">
      {ownStyleCount > 0 && (
        <p className="rounded-lg border border-gold/30 bg-gold/5 px-4 py-3 text-xs text-muted-foreground">
          {ownStyleCount} line{ownStyleCount === 1 ? " keeps its" : "s keep their"} own style from Advanced mode. Changes here
          won't erase it.
        </p>
      )}

      <Panel title="Style presets">
        <div className="grid grid-cols-2 gap-2">
          {STYLE_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => onPreset(p.style)}
              className="rounded-lg border border-border bg-surface px-3 py-3 text-left text-sm transition-colors hover:border-gold/50"
            >
              {p.name}
            </button>
          ))}
        </div>
      </Panel>

      <Panel
        title="Text"
        action={
          <Button variant="ghost" size="sm" onClick={onReset}>
            <RotateCcw /> Reset
          </Button>
        }
      >
        <div className="space-y-5">
          <Control label="Font library">
            <div className="grid max-h-56 grid-cols-2 gap-1.5 overflow-y-auto pr-1">
              {BEGINNER_FONTS.map((f) => (
                <button
                  key={f.family}
                  type="button"
                  onClick={() => onPatch({ fontFamily: f.family })}
                  aria-pressed={style.fontFamily === f.family}
                  className={cn(
                    "rounded-lg border px-3 py-2 text-left transition-colors",
                    style.fontFamily === f.family ? "border-gold/70 bg-gold/10" : "border-border bg-surface hover:border-gold/40",
                  )}
                >
                  <span className="block truncate text-base text-foreground" style={{ fontFamily: defaultFontStack(f.family) }}>
                    {f.sample}
                  </span>
                  <span className="block truncate text-[11px] text-muted-foreground">{f.family}</span>
                </button>
              ))}
            </div>
            <p className="text-[11px] text-muted-foreground">
              {inGrid ? "More than 1,000 fonts are in Advanced mode." : `Using ${style.fontFamily}, picked in Advanced mode.`}
            </p>
          </Control>

          <Control label="Font size" value={`${style.fontSize}px`}>
            <Slider
              aria-label="Font size"
              value={[style.fontSize]}
              min={FONT_SIZE_RANGE.min}
              max={FONT_SIZE_RANGE.max}
              onValueChange={([v = style.fontSize]) => onPatch({ fontSize: v }, "fontSize")}
            />
          </Control>

          <Control label="Text colour">
            <ColorPicker value={style.textColor} onChange={(v) => onPatch({ textColor: v }, "textColor")} />
          </Control>

          <ToggleRow label="Word highlighting" checked={style.highlightWords} onChange={(v) => onPatch({ highlightWords: v })} />
          {style.highlightWords && (
            <Control label="Highlight colour">
              <ColorPicker value={style.highlightColor} onChange={(v) => onPatch({ highlightColor: v }, "highlightColor")} />
            </Control>
          )}
        </div>
      </Panel>

      <Panel title="Animation & position">
        <div className="space-y-5">
          <Control label="Animation">
            <div className="grid grid-cols-3 gap-1.5">
              {ANIMATIONS.map((a) => (
                <Chip key={a.id} active={style.animation === a.id} onClick={() => onPatch({ animation: a.id })}>
                  {a.label}
                </Chip>
              ))}
            </div>
          </Control>
          <Control label="Position">
            <div className="grid grid-cols-3 gap-1.5">
              {POSITIONS.map((p) => (
                <Chip key={p.id} active={style.y === p.y && style.x === 50} onClick={() => onPatch({ x: 50, y: p.y })}>
                  {p.label}
                </Chip>
              ))}
            </div>
          </Control>
        </div>
      </Panel>
    </div>
  );
}
