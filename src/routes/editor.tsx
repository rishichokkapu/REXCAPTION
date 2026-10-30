import { createFileRoute } from "@tanstack/react-router";
import { Pause, Play, Plus, Redo2, Undo2 } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";

import { PageHeader } from "@/components/common/PageHeader";
import { Panel } from "@/components/common/Panel";
import { SampleBadge } from "@/components/common/NotConnectedNotice";
import { AdvancedStyleControls } from "@/components/editor/AdvancedStyleControls";
import { BeginnerControls } from "@/components/editor/BeginnerControls";
import { ScopeButton } from "@/components/editor/controls";
import { CueListEditor } from "@/components/editor/CueListEditor";
import { EditorCanvas, type CanvasPatch } from "@/components/editor/EditorCanvas";
import { FontLibrary } from "@/components/editor/FontLibrary";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useHistory } from "@/hooks/use-history";
import { useSamplePlayback } from "@/hooks/use-sample-playback";
import { BEGINNER_TEXT_KEYS, DEFAULT_CAPTION_STYLE, type CaptionStyle, type PresetStyle } from "@/lib/caption-style";
import {
  activeCues,
  addCueAfter,
  applyStylePatch,
  hasOverride,
  moveLayer,
  patchShared,
  presetPatch,
  removeCue,
  resetLineStyle,
  resolveStyle,
  updateCue,
  usedFontFamilies,
  type EditorDoc,
  type StyleScope,
} from "@/lib/editor-doc";
import { getFontEntry } from "@/lib/fonts/catalog";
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
        content: "Style captions in a simple Beginner mode or an Advanced mode with 1,000+ fonts, per-line styling and fine typography.",
      },
      { property: "og:title", content: "Caption Editor — REXCAPTION" },
      {
        property: "og:description",
        content: "A live caption workspace with Beginner and Advanced modes, a multilingual font library and drag-to-position captions.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: EditorPage,
});

type Mode = "beginner" | "advanced";
type Tab = "fonts" | "style" | "lines";

const MODE_KEY = "rexcaption:editor-mode";
const INITIAL_DOC: EditorDoc = { base: DEFAULT_CAPTION_STYLE, cues: SAMPLE_CUES };

const BEGINNER_DEFAULTS = Object.fromEntries(BEGINNER_TEXT_KEYS.map((k) => [k, DEFAULT_CAPTION_STYLE[k]])) as Partial<CaptionStyle>;

const tabClass = "data-[state=active]:bg-accent data-[state=active]:text-gold";
/** Fades panels in when the mode changes; skipped for reduced motion. */
const switchAnim = "animate-in fade-in-0 slide-in-from-bottom-1 duration-300 motion-reduce:animate-none";

function isTyping(el: EventTarget | null) {
  return el instanceof HTMLElement && (el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName));
}

function EditorPage() {
  const [mode, setModeState] = useState<Mode>("beginner");
  const [tabPref, setTab] = useState<Tab>("style");
  const [aspect, setAspect] = useState<"16/9" | "9/16">("16/9");
  const [language, setLanguage] = useState("en");
  const [scopePref, setScopePref] = useState<StyleScope>("all");
  const [selectedId, setSelectedId] = useState<number | null>(SAMPLE_CUES[0]?.id ?? null);
  const history = useHistory<EditorDoc>(INITIAL_DOC);
  const doc = history.state;
  const { playing, setPlaying, time, total, setTime } = useSamplePlayback(doc.cues, false);

  const advanced = mode === "advanced";
  // The Fonts tab only exists in Advanced Mode.
  const tab: Tab = !advanced && tabPref === "fonts" ? "style" : tabPref;

  // Remember the last mode (read after hydration so server and browser match).
  useEffect(() => {
    const saved = window.localStorage.getItem(MODE_KEY);
    if (saved === "advanced" || saved === "beginner") setModeState(saved);
  }, []);
  const setMode = (m: Mode) => {
    setModeState(m);
    window.localStorage.setItem(MODE_KEY, m);
  };

  const selected = doc.cues.find((c) => c.id === selectedId);
  // Beginner Mode always styles every line; per-line styling is Advanced-only.
  const scope: StyleScope = advanced && scopePref === "line" && selected ? "line" : "all";
  const current = scope === "line" ? resolveStyle(doc.base, selected) : doc.base;
  const visible = useMemo(() => activeCues(doc.cues, time), [doc.cues, time]);
  const liveIds = useMemo(() => new Set(visible.map((c) => c.id)), [visible]);
  const ownStyleCount = doc.cues.filter((c) => hasOverride(c)).length;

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

  /** Advanced edits: all lines (bulk) or the selected line only. */
  const patchAdvanced = useCallback(
    (p: Partial<CaptionStyle>, key: string | null = null) =>
      history.set(
        (d) => applyStylePatch(d, scope, selectedId, p),
        key ? `style:${scope}:${scope === "line" ? selectedId : ""}:${key}` : null,
      ),
    [history, scope, selectedId],
  );

  /** Beginner edits: the shared style, never erasing per-line looks made in Advanced. */
  const patchBeginner = useCallback(
    (p: Partial<CaptionStyle>, key: string | null = null) =>
      history.set((d) => patchShared(d, null, p), key ? `shared::${key}` : null),
    [history],
  );

  const onCanvasPatch: CanvasPatch = (cueId, p, key) =>
    advanced
      ? history.set((d) => applyStylePatch(d, scope, cueId, p), `style:${scope}:${scope === "line" ? cueId : ""}:${key}`)
      : history.set((d) => patchShared(d, cueId, p), `shared:${cueId}:${key}`);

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
  const lineLabel = selected ? `Line ${doc.cues.indexOf(selected) + 1} only` : "Selected line";

  return (
    <>
      <PageHeader
        eyebrow="Caption Editor"
        title={
          <>
            Style every <em className="text-gold-gradient">word.</em>
          </>
        }
        description={
          advanced
            ? "Advanced mode: the full font library, per-line styling and fine typography. Your captions carry over between modes."
            : "Beginner mode: the essentials. Drag captions on the video, resize them with the corner handles, and every change shows instantly."
        }
        actions={
          <Tabs value={mode} onValueChange={(v) => setMode(v as Mode)}>
            <TabsList className="bg-surface p-1" aria-label="Editor mode">
              <TabsTrigger value="beginner" className={cn("px-4", tabClass)}>
                Beginner
              </TabsTrigger>
              <TabsTrigger value="advanced" className={cn("px-4", tabClass)}>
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
                      className={cn("rounded px-2 py-1 font-mono text-[11px]", aspect === a ? "bg-accent text-gold" : "text-muted-foreground")}
                    >
                      {a === "16/9" ? "16:9" : "9:16"}
                    </button>
                  ))}
                </div>
              </div>
            }
          >
            {/* Toolbar */}
            <div className="mb-3 flex min-h-8 flex-wrap items-center gap-2">
              <Button variant="subtle" size="sm" onClick={history.undo} disabled={!history.canUndo} aria-label="Undo" title="Undo (Ctrl+Z)">
                <Undo2 /> Undo
              </Button>
              <Button variant="subtle" size="sm" onClick={history.redo} disabled={!history.canRedo} aria-label="Redo" title="Redo (Ctrl+Shift+Z)">
                <Redo2 /> Redo
              </Button>
              {advanced && (
                <div className={cn("ml-auto flex rounded-md border border-border p-0.5", switchAnim)} role="group" aria-label="Apply style changes to">
                  <ScopeButton active={scope === "all"} onClick={() => setScopePref("all")}>
                    All lines
                  </ScopeButton>
                  <ScopeButton active={scope === "line"} disabled={!selected} onClick={() => setScopePref("line")}>
                    {lineLabel}
                  </ScopeButton>
                </div>
              )}
            </div>

            <EditorCanvas
              base={doc.base}
              cues={visible}
              time={time}
              selectedId={selectedId}
              ratio={aspect === "16/9" ? 16 / 9 : 9 / 16}
              safeArea={false}
              onSelect={setSelectedId}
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
              {advanced
                ? scope === "all"
                  ? "Changes apply to every line. Pick “Line only” to style or move just the selected line. "
                  : "Changes apply only to the selected line. "
                : ""}
              Drag to move · corner handles or Ctrl + scroll to resize · arrow keys nudge.
            </p>
          </Panel>
        </div>

        {/* Controls */}
        <Tabs value={tab} onValueChange={(v) => setTab(v as Tab)} className="min-w-0">
          <TabsList className={cn("grid w-full bg-surface p-1", advanced ? "grid-cols-3" : "grid-cols-2")}>
            {advanced && (
              <TabsTrigger value="fonts" className={tabClass}>
                Fonts
              </TabsTrigger>
            )}
            <TabsTrigger value="style" className={tabClass}>
              Style
            </TabsTrigger>
            <TabsTrigger value="lines" className={tabClass}>
              Lines · {doc.cues.length}
            </TabsTrigger>
          </TabsList>

          {advanced && (
            <TabsContent value="fonts" className={cn("mt-4 space-y-4", switchAnim)}>
              <Panel title="Font library" description={`Current: ${current.fontFamily}`}>
                <FontLibrary
                  value={current.fontFamily}
                  onPick={(family) => patchAdvanced({ fontFamily: family })}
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
          )}

          <TabsContent value="style" className="mt-4">
            <div key={mode} className={switchAnim}>
              {advanced ? (
                <AdvancedStyleControls
                  style={current}
                  onPatch={(p, key) => patchAdvanced(p, key ?? null)}
                  onPreset={(preset: PresetStyle) => patchAdvanced(presetPatch(preset))}
                  onReset={() =>
                    scope === "line" && selectedId !== null
                      ? history.set((d) => resetLineStyle(d, selectedId))
                      : patchAdvanced(presetPatch(DEFAULT_CAPTION_STYLE))
                  }
                />
              ) : (
                <BeginnerControls
                  style={doc.base}
                  onPatch={(p, key) => patchBeginner(p, key ?? null)}
                  onPreset={(preset) => patchBeginner(presetPatch(preset))}
                  onReset={() => patchBeginner(BEGINNER_DEFAULTS)}
                  ownStyleCount={ownStyleCount}
                />
              )}
            </div>
          </TabsContent>

          <TabsContent value="lines" className="mt-4">
            <Panel
              title="Caption lines"
              description={advanced ? "Edit text and timing. Select a line to style or move it on its own." : "Edit the words and timing of each caption."}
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
                  simple={!advanced}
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
