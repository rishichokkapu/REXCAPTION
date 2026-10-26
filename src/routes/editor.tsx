import { createFileRoute } from "@tanstack/react-router";
import { Pause, Play, RotateCcw } from "lucide-react";
import { useState, type ReactNode } from "react";

import { PageHeader } from "@/components/common/PageHeader";
import { Panel } from "@/components/common/Panel";
import { SampleBadge } from "@/components/common/NotConnectedNotice";
import { CaptionPreview } from "@/components/editor/CaptionPreview";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useSamplePlayback } from "@/hooks/use-sample-playback";
import {
  ANIMATIONS,
  COLOR_PRESETS,
  DEFAULT_CAPTION_STYLE,
  STYLE_PRESETS,
  defaultFontStack,
  type CaptionBackground,
  type CaptionStyle,
} from "@/lib/caption-style";
import { SAMPLE_CUES } from "@/lib/sample-data";
import { formatDuration } from "@/lib/subtitles";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/editor")({
  head: () => ({
    meta: [
      { title: "Caption Editor — REXCAPTION" },
      {
        name: "description",
        content: "Style captions with fonts, colours, animations, positioning and word-by-word highlighting.",
      },
      { property: "og:title", content: "Caption Editor — REXCAPTION" },
      {
        property: "og:description",
        content: "Live caption styling with beginner and advanced modes.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: EditorPage,
});

type Mode = "beginner" | "advanced";

/** Fonts loaded in __root.tsx; the full searchable library is still being built. */
const QUICK_FONTS: { family: string; indic?: boolean }[] = [
  { family: "Montserrat" },
  { family: "Bebas Neue" },
  { family: "Anton" },
  { family: "Oswald" },
  { family: "Manrope" },
  { family: "Poppins" },
  { family: "Playfair Display" },
  { family: "Instrument Serif" },
  { family: "Caveat" },
  { family: "Roboto Condensed" },
  { family: "Noto Sans Devanagari", indic: true },
  { family: "Noto Sans Telugu", indic: true },
  { family: "Noto Sans Tamil", indic: true },
  { family: "Baloo 2", indic: true },
];

const POSITIONS = [
  { id: "top", label: "Top", y: 12 },
  { id: "middle", label: "Middle", y: 50 },
  { id: "bottom", label: "Bottom", y: 85 },
] as const;

function EditorPage() {
  const [mode, setMode] = useState<Mode>("beginner");
  const [aspect, setAspect] = useState<"16/9" | "9/16">("16/9");
  const [style, setStyle] = useState<CaptionStyle>(DEFAULT_CAPTION_STYLE);
  const { cue, activeWord, playing, setPlaying, time, total, setTime } = useSamplePlayback(SAMPLE_CUES);

  const update = <K extends keyof CaptionStyle>(key: K, value: CaptionStyle[K]) =>
    setStyle((s) => ({ ...s, [key]: value }));

  return (
    <>
      <PageHeader
        eyebrow="Caption Editor"
        title={
          <>
            Style every <em className="text-gold-gradient">word.</em>
          </>
        }
        description="Changes show instantly in the live preview."
        actions={
          <Tabs value={mode} onValueChange={(v) => setMode(v as Mode)}>
            <TabsList className="bg-surface p-1">
              <TabsTrigger value="beginner" className="px-4 data-[state=active]:bg-accent data-[state=active]:text-gold">
                Beginner
              </TabsTrigger>
              <TabsTrigger value="advanced" className="px-4 data-[state=active]:bg-accent data-[state=active]:text-gold">
                Advanced
              </TabsTrigger>
            </TabsList>
          </Tabs>
        }
      />

      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-10 sm:px-6 lg:grid-cols-[1fr_400px]">
        {/* Preview */}
        <div className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <Panel
            title="Live preview"
            action={
              <div className="flex items-center gap-2">
                <SampleBadge label="Sample clip" />
                <div className="flex rounded-md border border-border p-0.5">
                  {(["16/9", "9/16"] as const).map((a) => (
                    <button
                      key={a}
                      type="button"
                      onClick={() => setAspect(a)}
                      className={cn(
                        "rounded px-2 py-1 font-mono text-[11px]",
                        aspect === a ? "bg-accent text-gold" : "text-muted-foreground",
                      )}
                    >
                      {a === "16/9" ? "16:9" : "9:16"}
                    </button>
                  ))}
                </div>
              </div>
            }
          >
            <CaptionPreview style={style} text={cue.text} activeWord={activeWord} cueKey={cue.id} aspect={aspect} />
            <div className="mt-4 flex items-center gap-3">
              <Button variant="subtle" size="icon" onClick={() => setPlaying(!playing)} aria-label={playing ? "Pause" : "Play"}>
                {playing ? <Pause /> : <Play />}
              </Button>
              <Slider
                value={[time]}
                max={total}
                step={100}
                onValueChange={([v = 0]) => setTime(v)}
                className="flex-1"
                aria-label="Timeline"
              />
              <span className="w-24 text-right font-mono text-xs text-muted-foreground">
                {formatDuration(time)} / {formatDuration(total)}
              </span>
            </div>
          </Panel>
        </div>

        {/* Controls */}
        <div className="space-y-6">
          <Panel title="Style presets">
            <div className="grid grid-cols-2 gap-2">
              {STYLE_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setStyle({ ...DEFAULT_CAPTION_STYLE, ...p.style })}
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
              <Button variant="ghost" size="sm" onClick={() => setStyle(DEFAULT_CAPTION_STYLE)}>
                <RotateCcw /> Reset
              </Button>
            }
          >
            <div className="space-y-5">
              <Control label="Font library">
                <div className="grid max-h-56 grid-cols-2 gap-1.5 overflow-y-auto pr-1">
                  {QUICK_FONTS.map((f) => (
                    <button
                      key={f.family}
                      type="button"
                      onClick={() => update("fontFamily", f.family)}
                      aria-pressed={style.fontFamily === f.family}
                      className={cn(
                        "rounded-lg border px-3 py-2 text-left transition-colors",
                        style.fontFamily === f.family ? "border-gold/70 bg-gold/10" : "border-border bg-surface hover:border-gold/40",
                      )}
                    >
                      <span className="block truncate text-base text-foreground" style={{ fontFamily: defaultFontStack(f.family) }}>
                        {f.indic ? "अ ఆ த Aa" : "Aa Caption"}
                      </span>
                      <span className="block truncate text-[11px] text-muted-foreground">{f.family}</span>
                    </button>
                  ))}
                </div>
              </Control>

              <Control label="Font size" value={`${style.fontSize}px`}>
                <Slider value={[style.fontSize]} min={20} max={90} onValueChange={([v = 0]) => update("fontSize", v)} />
              </Control>

              <Control label="Text colour">
                <ColorPicker value={style.textColor} onChange={(v) => update("textColor", v)} />
              </Control>

              <ToggleRow label="Word highlighting" checked={style.highlightWords} onChange={(v) => update("highlightWords", v)} />
              {style.highlightWords && (
                <Control label="Highlight colour">
                  <ColorPicker value={style.highlightColor} onChange={(v) => update("highlightColor", v)} />
                </Control>
              )}
            </div>
          </Panel>

          <Panel title="Animation & position">
            <div className="space-y-5">
              <Control label="Animation">
                <div className="grid grid-cols-3 gap-1.5">
                  {ANIMATIONS.map((a) => (
                    <Chip key={a.id} active={style.animation === a.id} onClick={() => update("animation", a.id)}>
                      {a.label}
                    </Chip>
                  ))}
                </div>
              </Control>
              <Control label="Position">
                <div className="grid grid-cols-3 gap-1.5">
                  {POSITIONS.map((p) => (
                    <Chip key={p.id} active={style.y === p.y} onClick={() => update("y", p.y)}>
                      {p.label}
                    </Chip>
                  ))}
                </div>
              </Control>
            </div>
          </Panel>

          {mode === "advanced" && (
            <Panel title="Advanced" description="Fine-tune every detail.">
              <div className="space-y-5">
                <Control label="Font weight" value={String(style.fontWeight)}>
                  <Slider value={[style.fontWeight]} min={400} max={900} step={100} onValueChange={([v = 0]) => update("fontWeight", v)} />
                </Control>
                <Control label="Letter spacing" value={`${(style.letterSpacing / 100).toFixed(2)}em`}>
                  <Slider value={[style.letterSpacing]} min={-5} max={20} onValueChange={([v = 0]) => update("letterSpacing", v)} />
                </Control>
                <Control label="Outline width" value={`${style.strokeWidth}`}>
                  <Slider value={[style.strokeWidth]} min={0} max={8} onValueChange={([v = 0]) => update("strokeWidth", v)} />
                </Control>
                {style.strokeWidth > 0 && (
                  <Control label="Outline colour">
                    <ColorPicker value={style.strokeColor} onChange={(v) => update("strokeColor", v)} />
                  </Control>
                )}
                <Control label="Background">
                  <div className="grid grid-cols-3 gap-1.5">
                    {(["none", "box", "pill"] as CaptionBackground[]).map((b) => (
                      <Chip key={b} active={style.background === b} onClick={() => update("background", b)}>
                        <span className="capitalize">{b}</span>
                      </Chip>
                    ))}
                  </div>
                </Control>
                {style.background !== "none" && (
                  <>
                    <Control label="Background colour">
                      <ColorPicker value={style.backgroundColor} onChange={(v) => update("backgroundColor", v)} />
                    </Control>
                    <Control label="Background opacity" value={`${style.backgroundOpacity}%`}>
                      <Slider value={[style.backgroundOpacity]} min={0} max={100} onValueChange={([v = 0]) => update("backgroundOpacity", v)} />
                    </Control>
                  </>
                )}
                <Control label="Horizontal position" value={`${style.x}%`}>
                  <Slider value={[style.x]} min={5} max={95} onValueChange={([v = 50]) => update("x", v)} />
                </Control>
                <Control label="Vertical position" value={`${style.y}%`}>
                  <Slider value={[style.y]} min={5} max={95} onValueChange={([v = 50]) => update("y", v)} />
                </Control>
                <ToggleRow label="Uppercase" checked={style.uppercase} onChange={(v) => update("uppercase", v)} />
                <ToggleRow label="Drop shadow" checked={style.shadow} onChange={(v) => update("shadow", v)} />
              </div>
            </Panel>
          )}
        </div>
      </div>
    </>
  );
}

function Control({ label, value, children }: { label: string; value?: string; children: ReactNode }) {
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

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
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

function ToggleRow({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-border bg-surface px-4 py-3 text-sm">
      {label}
      <Switch checked={checked} onCheckedChange={onChange} />
    </label>
  );
}

/** User-selected colours are runtime values, so swatches use inline styles. */
function ColorPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {COLOR_PRESETS.map((c) => (
        <button
          key={c}
          type="button"
          onClick={() => onChange(c)}
          aria-label={`Colour ${c}`}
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
