import { createFileRoute } from "@tanstack/react-router";
import { Minus, Pause, Play, Plus, Redo2, RotateCcw, Undo2 } from "lucide-react";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";

import { PageHeader } from "@/components/common/PageHeader";
import { Panel } from "@/components/common/Panel";
import { SampleBadge } from "@/components/common/NotConnectedNotice";
import { CueListEditor } from "@/components/editor/CueListEditor";
import { EditorCanvas, type CanvasPatch } from "@/components/editor/EditorCanvas";
import { FontLibrary } from "@/components/editor/FontLibrary";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useHistory } from "@/hooks/use-history";
import { useSamplePlayback } from "@/hooks/use-sample-playback";
import {
  ANIMATIONS,
  COLOR_PRESETS,
  DEFAULT_CAPTION_STYLE,
  EFFECTS,
  FONT_SIZE_RANGE,
  STYLE_PRESETS,
  type CaptionAlign,
  type CaptionBackground,
  type CaptionStyle,
} from "@/lib/caption-style";
import {
  activeCues,
  addCueAfter,
  applyStylePatch,
  clampFontSize,
  moveLayer,
  presetPatch,
  removeCue,
  resetLineStyle,
  resolveStyle,
  updateCue,
  usedFontFamilies,
  type EditorDoc,
  type StyleScope,
} from "@/lib/editor-doc";
import { availableWeightRange, getFontEntry } from "@/lib/fonts/catalog";
import { loadFont } from "@/lib/fonts/font-loader";
import { getLanguage } from "@/lib/languages";
import { SAMPLE_CUES, SAMPLE_TRANSLATIONS } from "@/lib/sample-data";
import { applyTranslation, formatDuration } from "@/lib/subtitles";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/editor")({
  head: () => ({
    meta: [
      { title: "Caption Editor — REXCAPTION" },
      {
        name: "description",
        content: "Drag, resize and style captions with 1,000+ fonts, per-line styling, undo and redo, and a live preview.",
      },
      { property: "og:title", content: "Caption Editor — REXCAPTION" },
      {
        property: "og:description",
        content: "A live caption workspace with a searchable multilingual font library and drag-to-position captions.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: EditorPage,
});

type Mode = "beginner" | "advanced";

const POSITIONS = [
  { id: "top", label: "Top", y: 12 },
  { id: "middle", label: "Middle", y: 50 },
  { id: "bottom", label: "Bottom", y: 85 },
] as const;

const INITIAL_DOC: EditorDoc = { base: DEFAULT_CAPTION_STYLE, cues: SAMPLE_CUES };

function isTyping(el: EventTarget | null) {
  return el instanceof HTMLElement && (el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName));
}

function EditorPage() {
  const [mode, setMode] = useState<Mode>("beginner");
  const [aspect, setAspect] = useState<"16/9" | "9/16">("16/9");
  const [language, setLanguage] = useState("en");
  const [scopePref, setScopePref] = useState<StyleScope>("all");
  const [selectedId, setSelectedId] = useState<number | null>(SAMPLE_CUES[0]?.id ?? null);
  const history = useHistory<EditorDoc>(INITIAL_DOC);
  const doc = history.state;
  const { playing, setPlaying, time, total, setTime } = useSamplePlayback(doc.cues, false);

  const selected = doc.cues.find((c) => c.id === selectedId);
  const scope: StyleScope = scopePref === "line" && selected ? "line" : "all";
  const current = scope === "line" ? resolveStyle(doc.base, selected) : doc.base;
  const visible = useMemo(() => activeCues(doc.cues, time), [doc.cues, time]);
  const liveIds = useMemo(() => new Set(visible.map((c) => c.id)), [visible]);

  // Drop a selection whose line was deleted (e.g. after undo of an add).
  useEffect(() => {
    if (selectedId !== null && !selected) setSelectedId(null);
  }, [selectedId, selected]);

  // Load every font the captions use (all weights).
  const families = usedFontFamilies(doc).join("|");
  useEffect(() => {
    families.split("|").forEach((f) => {
      const entry = getFontEntry(f);
      if (entry) void loadFont(entry, "full", "Aa");
    });
  }, [families]);

  // Ctrl/Cmd+Z undo, Ctrl/Cmd+Shift+Z or Ctrl+Y redo (text fields keep their own undo).
  const { undo, redo } = history;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || isTyping(e.target)) return;
      const k = e.key.toLowerCase();
      if (k === "z" && !e.shiftKey) {
        e.preventDefault();
        undo();
      } else if ((k === "z" && e.shiftKey) || k === "y") {
        e.preventDefault();
        redo();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo, redo]);

  const patchStyle = useCallback(
    (p: Partial<CaptionStyle>, key: string | null = null) =>
      history.set(
        (d) => applyStylePatch(d, scope, selectedId, p),
        key ? `style:${scope}:${scope === "line" ? selectedId : ""}:${key}` : null,
      ),
    [history, scope, selectedId],
  );

  const onCanvasPatch: CanvasPatch = (cueId, p, key) =>
    history.set(
      (d) => applyStylePatch(d, scope, cueId, p),
      `style:${scope}:${scope === "line" ? cueId : ""}:${key}`,
    );

  const selectCue = (id: number | null) => setSelectedId(id);

  const seekTo = (id: number) => {
    const cue = doc.cues.find((c) => c.id === id);
    setSelectedId(id);
    if (cue && !(time >= cue.start && time < cue.end)) setTime(cue.start);
  };

  const addLine = (afterId: number | null) => {
    const { doc: next, id } = addCueAfter(doc, afterId);
    history.set(() => next);
    const cue = next.cues.find((c) => c.id === id);
    setSelectedId(id);
    if (cue) setTime(cue.start);
  };

  const sampleLines = SAMPLE_TRANSLATIONS[language];
  const langName = getLanguage(language)?.name ?? language;
  const font = getFontEntry(current.fontFamily);
  const weights = font ? availableWeightRange(font) : { min: 400, max: 900 };

  return (
    <>
      <PageHeader
        eyebrow="Caption Editor"
        title={
          <>
            Style every <em className="text-gold-gradient">word.</em>
          </>
        }
        description="Drag captions on the video, resize them with the corner handles, and every change shows instantly."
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

      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-10 sm:px-6 lg:grid-cols-[1fr_420px]">
        {/* Preview */}
        <div className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <Panel
            title="Live preview"
            action={
              <div className="flex flex-wrap items-center gap-2">
                <SampleBadge label="Sample clip" />
                <div className="flex rounded-md border border-border p-0.5" role="group" aria-label="Frame shape">
                  {(["16/9", "9/16"] as const).map((a) => (
                    <button
                      key={a}
                      type="button"
                      onClick={() => setAspect(a)}
                      aria-pressed={aspect === a}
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
            {/* Toolbar */}
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <Button variant="subtle" size="sm" onClick={history.undo} disabled={!history.canUndo} aria-label="Undo" title="Undo (Ctrl+Z)">
                <Undo2 /> Undo
              </Button>
              <Button variant="subtle" size="sm" onClick={history.redo} disabled={!history.canRedo} aria-label="Redo" title="Redo (Ctrl+Shift+Z)">
                <Redo2 /> Redo
              </Button>
              <div className="ml-auto flex rounded-md border border-border p-0.5" role="group" aria-label="Apply style changes to">
                <ScopeButton active={scope === "all"} onClick={() => setScopePref("all")}>
                  All lines
                </ScopeButton>
                <ScopeButton active={scope === "line"} disabled={!selected} onClick={() => setScopePref("line")}>
                  {selected ? `Line ${doc.cues.indexOf(selected) + 1} only` : "Selected line"}
                </ScopeButton>
              </div>
            </div>

            <EditorCanvas
              base={doc.base}
              cues={visible}
              time={time}
              selectedId={selectedId}
              ratio={aspect === "16/9" ? 16 / 9 : 9 / 16}
              safeArea={false}
              onSelect={selectCue}
              onPatch={onCanvasPatch}
              onInteract={() => setPlaying(false)}
            />

            <div className="mt-4 flex items-center gap-3">
              <Button variant="subtle" size="icon" onClick={() => setPlaying(!playing)} aria-label={playing ? "Pause" : "Play"}>
                {playing ? <Pause /> : <Play />}
              </Button>
              <Slider
                value={[time]}
                max={Math.max(total, 1)}
                step={100}
                onValueChange={([v = 0]) => setTime(v)}
                className="flex-1"
                aria-label="Timeline"
              />
              <span className="w-24 text-right font-mono text-xs text-muted-foreground">
                {formatDuration(time)} / {formatDuration(total)}
              </span>
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              {scope === "all"
                ? "Changes apply to every line. Pick “Line only” to style or move just the selected line."
                : "Changes apply only to the selected line."}{" "}
              Drag to move · corner handles or Ctrl + scroll to resize · arrow keys nudge.
            </p>
          </Panel>
        </div>

        {/* Controls */}
        <Tabs defaultValue="fonts" className="min-w-0">
          <TabsList className="grid w-full grid-cols-3 bg-surface p-1">
            <TabsTrigger value="fonts" className="data-[state=active]:bg-accent data-[state=active]:text-gold">
              Fonts
            </TabsTrigger>
            <TabsTrigger value="style" className="data-[state=active]:bg-accent data-[state=active]:text-gold">
              Style
            </TabsTrigger>
            <TabsTrigger value="lines" className="data-[state=active]:bg-accent data-[state=active]:text-gold">
              Lines · {doc.cues.length}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="fonts" className="mt-4 space-y-4">
            <Panel title="Font library" description={`Current: ${current.fontFamily}`}>
              <FontLibrary
                value={current.fontFamily}
                onPick={(family) => patchStyle({ fontFamily: family })}
                language={language}
                onLanguageChange={setLanguage}
              />
            </Panel>
            {sampleLines && language !== "en" && (
              <Panel>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm text-muted-foreground">
                    See your font with sample {langName} lines. <SampleBadge label="Hand-written sample" />
                  </p>
                  <Button
                    variant="goldOutline"
                    size="sm"
                    onClick={() => history.set((d) => ({ ...d, cues: applyTranslation(d.cues, sampleLines) }))}
                  >
                    Use {langName} sample
                  </Button>
                </div>
              </Panel>
            )}
          </TabsContent>

          <TabsContent value="style" className="mt-4 space-y-4">
            <Panel title="Style presets" description="Presets change the look; captions stay where you put them.">
              <div className="grid grid-cols-2 gap-2">
                {STYLE_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => patchStyle(presetPatch(p.style))}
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
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    scope === "line" && selectedId !== null
                      ? history.set((d) => resetLineStyle(d, selectedId))
                      : patchStyle(presetPatch(DEFAULT_CAPTION_STYLE))
                  }
                >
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

            {mode === "advanced" && (
              <Panel title="Advanced" description="Fine-tune every detail.">
                <div className="space-y-5">
                  <Control label="Font weight" value={String(current.fontWeight)}>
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
                        <Slider value={[current.backgroundOpacity]} min={0} max={100} onValueChange={([v = 0]) => patchStyle({ backgroundOpacity: v }, "backgroundOpacity")} />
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
            )}
          </TabsContent>

          <TabsContent value="lines" className="mt-4">
            <Panel
              title="Caption lines"
              description="Edit text and timing. Select a line to style or move it on its own."
              action={
                <Button variant="goldOutline" size="sm" onClick={() => addLine(null)}>
                  <Plus /> Add line
                </Button>
              }
            >
              <div className="max-h-[640px] overflow-y-auto pr-1">
                <CueListEditor
                  cues={doc.cues}
                  selectedId={selectedId}
                  liveIds={liveIds}
                  onSelect={(c) => seekTo(c.id)}
                  onPlayFrom={(c) => {
                    setSelectedId(c.id);
                    setTime(c.start);
                    setPlaying(true);
                  }}
                  onChange={(id, p, key) => history.set((d) => updateCue(d, id, p), key)}
                  onAddAfter={addLine}
                  onRemove={(id) => history.set((d) => removeCue(d, id))}
                  onLayer={(id, delta) => history.set((d) => moveLayer(d, id, delta))}
                  onResetStyle={(id) => history.set((d) => resetLineStyle(d, id))}
                />
              </div>
            </Panel>
          </TabsContent>
        </Tabs>
      </div>
    </>
  );
}

/** The one numeric size control; the preview's corner handles edit the same value. */
function SizeControl({ value, onChange }: { value: number; onChange: (v: number) => void }) {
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

function ScopeButton({ active, disabled, onClick, children }: { active: boolean; disabled?: boolean; onClick: () => void; children: ReactNode }) {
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
