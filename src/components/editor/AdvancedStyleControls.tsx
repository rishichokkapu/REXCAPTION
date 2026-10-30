/** Advanced Mode style panels: everything in Beginner plus professional typography and layout controls. */
import { RotateCcw } from "lucide-react";

import { Panel } from "@/components/common/Panel";
import { Chip, ColorPicker, Control, POSITIONS, SizeControl, ToggleRow } from "@/components/editor/controls";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import {
  ANIMATIONS,
  EFFECTS,
  STYLE_PRESETS,
  type CaptionAlign,
  type CaptionBackground,
  type CaptionStyle,
  type PresetStyle,
} from "@/lib/caption-style";
import { availableWeightRange, getFontEntry } from "@/lib/fonts/catalog";

interface AdvancedStyleControlsProps {
  /** Style being edited (all lines, or the selected line's resolved style). */
  style: CaptionStyle;
  onPatch: (patch: Partial<CaptionStyle>, key?: string) => void;
  onPreset: (preset: PresetStyle) => void;
  onReset: () => void;
}

export function AdvancedStyleControls({ style: current, onPatch: patchStyle, onPreset, onReset }: AdvancedStyleControlsProps) {
  const font = getFontEntry(current.fontFamily);
  const weights = font ? availableWeightRange(font) : { min: 400, max: 900 };

  return (
    <div className="space-y-4">
      <Panel title="Style presets" description="Presets change the look; captions stay where you put them.">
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
          <SizeControl value={current.fontSize} onChange={(v) => patchStyle({ fontSize: v }, "size")} />
          <Control label="Text colour">
            <ColorPicker value={current.textColor} onChange={(v) => patchStyle({ textColor: v }, "textColor")} />
          </Control>
          <ToggleRow label="Word highlighting" checked={current.highlightWords} onChange={(v) => patchStyle({ highlightWords: v })} />
          {current.highlightWords && (
            <Control label="Highlight colour">
              <ColorPicker value={current.highlightColor} onChange={(v) => patchStyle({ highlightColor: v }, "highlightColor")} />
            </Control>
          )}
        </div>
      </Panel>

      <Panel title="Animation & position">
        <div className="space-y-5">
          <Control label="Animation">
            <div className="grid grid-cols-3 gap-1.5">
              {ANIMATIONS.map((a) => (
                <Chip key={a.id} active={current.animation === a.id} onClick={() => patchStyle({ animation: a.id })}>
                  {a.label}
                </Chip>
              ))}
            </div>
          </Control>
          <Control label="Quick position">
            <div className="grid grid-cols-3 gap-1.5">
              {POSITIONS.map((p) => (
                <Chip key={p.id} active={current.y === p.y && current.x === 50} onClick={() => patchStyle({ x: 50, y: p.y })}>
                  {p.label}
                </Chip>
              ))}
            </div>
          </Control>
        </div>
      </Panel>

      <Panel title="Fine-tune" description="Professional typography and layout.">
        <div className="space-y-5">
          <Control label="Font weight" value={weights.min === weights.max ? `${weights.min} (only weight)` : String(current.fontWeight)}>
            <Slider
              value={[Math.min(weights.max, Math.max(weights.min, current.fontWeight))]}
              min={weights.min}
              max={weights.max}
              step={100}
              disabled={weights.min === weights.max}
              onValueChange={([v = 400]) => patchStyle({ fontWeight: v }, "fontWeight")}
            />
          </Control>
          {font?.italic && <ToggleRow label="Italic" checked={current.italic} onChange={(v) => patchStyle({ italic: v })} />}
          <Control label="Alignment">
            <div className="grid grid-cols-3 gap-1.5">
              {(["left", "center", "right"] as CaptionAlign[]).map((a) => (
                <Chip key={a} active={current.align === a} onClick={() => patchStyle({ align: a })}>
                  <span className="capitalize">{a}</span>
                </Chip>
              ))}
            </div>
          </Control>
          <Control label="Letter spacing" value={`${(current.letterSpacing / 100).toFixed(2)}em`}>
            <Slider value={[current.letterSpacing]} min={-5} max={20} onValueChange={([v = 0]) => patchStyle({ letterSpacing: v }, "letterSpacing")} />
          </Control>
          <Control label="Line height" value={(current.lineHeight / 100).toFixed(2)}>
            <Slider value={[current.lineHeight]} min={80} max={200} step={5} onValueChange={([v = 120]) => patchStyle({ lineHeight: v }, "lineHeight")} />
          </Control>
          <Control label="Wrap width" value={`${current.boxWidth}%`}>
            <Slider value={[current.boxWidth]} min={20} max={100} onValueChange={([v = 88]) => patchStyle({ boxWidth: v }, "boxWidth")} />
          </Control>
          <Control label="Outline width" value={`${current.strokeWidth}`}>
            <Slider value={[current.strokeWidth]} min={0} max={8} onValueChange={([v = 0]) => patchStyle({ strokeWidth: v }, "strokeWidth")} />
          </Control>
          {current.strokeWidth > 0 && (
            <Control label="Outline colour">
              <ColorPicker value={current.strokeColor} onChange={(v) => patchStyle({ strokeColor: v }, "strokeColor")} />
            </Control>
          )}
          <Control label="Effect">
            <div className="grid grid-cols-4 gap-1.5">
              {EFFECTS.map((ef) => (
                <Chip key={ef.id} active={current.effect === ef.id} onClick={() => patchStyle({ effect: ef.id })}>
                  {ef.label}
                </Chip>
              ))}
            </div>
          </Control>
          <Control label="Background">
            <div className="grid grid-cols-3 gap-1.5">
              {(["none", "box", "pill"] as CaptionBackground[]).map((b) => (
                <Chip key={b} active={current.background === b} onClick={() => patchStyle({ background: b })}>
                  <span className="capitalize">{b}</span>
                </Chip>
              ))}
            </div>
          </Control>
          {current.background !== "none" && (
            <>
              <Control label="Background colour">
                <ColorPicker value={current.backgroundColor} onChange={(v) => patchStyle({ backgroundColor: v }, "backgroundColor")} />
              </Control>
              <Control label="Background opacity" value={`${current.backgroundOpacity}%`}>
                <Slider
                  value={[current.backgroundOpacity]}
                  min={0}
                  max={100}
                  onValueChange={([v = 0]) => patchStyle({ backgroundOpacity: v }, "backgroundOpacity")}
                />
              </Control>
            </>
          )}
          <Control label="Horizontal position" value={`${current.x}%`}>
            <Slider value={[current.x]} min={0} max={100} step={0.5} onValueChange={([v = 50]) => patchStyle({ x: v }, "x")} />
          </Control>
          <Control label="Vertical position" value={`${current.y}%`}>
            <Slider value={[current.y]} min={0} max={100} step={0.5} onValueChange={([v = 50]) => patchStyle({ y: v }, "y")} />
          </Control>
          <ToggleRow label="Uppercase" checked={current.textCase === "upper"} onChange={(v) => patchStyle({ textCase: v ? "upper" : "none" })} />
          <ToggleRow label="Drop shadow" checked={current.shadow} onChange={(v) => patchStyle({ shadow: v })} />
        </div>
      </Panel>
    </div>
  );
}
