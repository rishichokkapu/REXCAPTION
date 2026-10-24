import { createFileRoute } from "@tanstack/react-router";
import { Check, Languages, Lock } from "lucide-react";
import { useMemo, useState } from "react";

import { LanguageSelect } from "@/components/common/LanguageSelect";
import { NotConnectedNotice, SampleBadge } from "@/components/common/NotConnectedNotice";
import { PageHeader } from "@/components/common/PageHeader";
import { Panel } from "@/components/common/Panel";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { GLOBAL_LANGUAGES, INDIAN_LANGUAGES, getLanguage } from "@/lib/languages";
import { SAMPLE_CUES, SAMPLE_TRANSLATIONS } from "@/lib/sample-data";
import { captionService } from "@/lib/services/caption-service";
import { runService } from "@/lib/services/run-service";
import { applyTranslation, formatTimestamp } from "@/lib/subtitles";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/translate")({
  head: () => ({
    meta: [
      { title: "Subtitle Translation — Auto Caption Writer AI" },
      {
        name: "description",
        content: "Translate subtitles into Telugu, Hindi, Tamil and many more languages while keeping every timestamp.",
      },
      { property: "og:title", content: "Subtitle Translation — Auto Caption Writer AI" },
      {
        property: "og:description",
        content: "Multilingual subtitle translation that preserves the original timing.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: TranslatePage,
});

function TranslatePage() {
  const [source, setSource] = useState("en");
  const [targets, setTargets] = useState<string[]>(["hi", "te", "ta"]);
  const previewable = targets.filter((t) => SAMPLE_TRANSLATIONS[t]);
  const [active, setActive] = useState("hi");
  const activeLang = previewable.includes(active) ? active : previewable[0];

  const translated = useMemo(
    () => (activeLang ? applyTranslation(SAMPLE_CUES, SAMPLE_TRANSLATIONS[activeLang]) : null),
    [activeLang],
  );

  const toggle = (code: string) =>
    setTargets((prev) => (prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]));

  return (
    <>
      <PageHeader
        eyebrow="Multilingual Translation"
        title={
          <>
            One video. <em className="text-gold-gradient">Every audience.</em>
          </>
        }
        description="Translate subtitles into many languages at once. Timing stays locked to the original."
      />
      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-10 sm:px-6 lg:grid-cols-[380px_1fr]">
        <Panel title="Languages" description={`${targets.length} target language${targets.length === 1 ? "" : "s"} selected`}>
          <div className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="src-lang" className="text-xs uppercase tracking-wider text-muted-foreground">
                Subtitle language
              </Label>
              <LanguageSelect id="src-lang" value={source} onChange={setSource} />
            </div>

            <LanguageChips title="Indian languages" codes={INDIAN_LANGUAGES.map((l) => l.code)} selected={targets} source={source} onToggle={toggle} />
            <LanguageChips title="Global languages" codes={GLOBAL_LANGUAGES.map((l) => l.code)} selected={targets} source={source} onToggle={toggle} />

            <NotConnectedNotice>
              Translation isn't connected yet. Sample translations are shown for Hindi, Telugu, Tamil and Spanish.
            </NotConnectedNotice>
            <Button
              variant="gold"
              size="lg"
              className="w-full"
              disabled={targets.length === 0}
              onClick={() =>
                runService(() =>
                  captionService.translateCues({ cues: SAMPLE_CUES, sourceLanguage: source, targetLanguages: targets }),
                )
              }
            >
              <Languages /> Translate {targets.length} language{targets.length === 1 ? "" : "s"}
            </Button>
          </div>
        </Panel>

        <Panel
          title="Side-by-side preview"
          description="Timestamps are copied from the original and never changed."
          action={<SampleBadge />}
        >
          {previewable.length > 0 && translated ? (
            <div className="space-y-4">
              <Tabs value={activeLang} onValueChange={setActive}>
                <TabsList className="h-auto flex-wrap bg-surface p-1">
                  {previewable.map((code) => (
                    <TabsTrigger key={code} value={code} className="data-[state=active]:bg-accent data-[state=active]:text-gold">
                      {getLanguage(code)?.name}
                    </TabsTrigger>
                  ))}
                </TabsList>
              </Tabs>
              <div className="overflow-hidden rounded-xl border border-border">
                <div className="hidden grid-cols-[170px_1fr_1fr] gap-4 border-b border-border bg-surface-raised px-4 py-2.5 font-mono text-[11px] uppercase tracking-wider text-muted-foreground md:grid">
                  <span>Timing</span>
                  <span>{getLanguage(source)?.name ?? "Original"}</span>
                  <span>{getLanguage(activeLang)?.name}</span>
                </div>
                <ol className="divide-y divide-border/70 bg-surface">
                  {SAMPLE_CUES.map((cue, i) => (
                    <li key={cue.id} className="grid gap-2 px-4 py-3.5 md:grid-cols-[170px_1fr_1fr] md:gap-4">
                      <span className="flex items-start gap-1.5 font-mono text-xs text-gold">
                        <Lock className="mt-0.5 size-3 shrink-0" />
                        {formatTimestamp(translated[i].start, ".")}
                        <br className="hidden md:block" />→ {formatTimestamp(translated[i].end, ".")}
                      </span>
                      <span className="text-sm text-muted-foreground">{cue.text}</span>
                      <span className="text-sm text-foreground">{translated[i].text}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          ) : (
            <p className="rounded-xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
              Select Hindi, Telugu, Tamil or Spanish to see a sample translation preview.
            </p>
          )}
        </Panel>
      </div>
    </>
  );
}

function LanguageChips({
  title,
  codes,
  selected,
  source,
  onToggle,
}: {
  title: string;
  codes: string[];
  selected: string[];
  source: string;
  onToggle: (code: string) => void;
}) {
  return (
    <div className="space-y-2">
      <p className="text-xs uppercase tracking-wider text-muted-foreground">{title}</p>
      <div className="flex flex-wrap gap-1.5">
        {codes
          .filter((c) => c !== source)
          .map((code) => {
            const on = selected.includes(code);
            const lang = getLanguage(code);
            return (
              <button
                key={code}
                type="button"
                onClick={() => onToggle(code)}
                aria-pressed={on}
                className={cn(
                  "inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs transition-colors",
                  on
                    ? "border-gold/60 bg-gold/15 text-gold"
                    : "border-border text-muted-foreground hover:border-gold/40 hover:text-foreground",
                )}
              >
                {on && <Check className="size-3" />}
                {lang?.name}
              </button>
            );
          })}
      </div>
    </div>
  );
}
