import type { ReactNode } from "react";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { LINE_LENGTH_RANGE, type CaptionSettings } from "@/lib/caption-settings";
import { cn } from "@/lib/utils";

interface Props {
  settings: CaptionSettings;
  onChange: <K extends keyof CaptionSettings>(key: K, value: CaptionSettings[K]) => void;
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="space-y-3">
      <legend className="mb-3 text-xs font-medium uppercase tracking-wider text-muted-foreground">{title}</legend>
      {children}
    </fieldset>
  );
}

function ToggleRow({
  id,
  label,
  hint,
  checked,
  onChange,
}: {
  id: string;
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-surface px-4 py-3">
      <Label htmlFor={id} className="flex cursor-pointer flex-col items-start gap-0.5 text-sm font-normal">
        {label}
        {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
      </Label>
      <Switch id={id} checked={checked} onCheckedChange={onChange} />
    </div>
  );
}

export function CaptionSettingsPanel({ settings, onChange }: Props) {
  return (
    <div className="space-y-7">
      <Section title="Line length">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <Label htmlFor="line-length" className="text-sm font-normal">
              Characters per line
            </Label>
            <span className="font-mono text-xs text-gold">{settings.maxCharsPerLine}</span>
          </div>
          <Slider
            id="line-length"
            aria-label="Characters per line"
            value={[settings.maxCharsPerLine]}
            min={LINE_LENGTH_RANGE.min}
            max={LINE_LENGTH_RANGE.max}
            onValueChange={([v = settings.maxCharsPerLine]) => onChange("maxCharsPerLine", v)}
          />
          <p className="text-xs text-muted-foreground">42 is a common standard. Shorter lines suit vertical videos.</p>
        </div>
        <div className="space-y-2">
          <p className="text-sm" id="lines-label">
            Lines per caption
          </p>
          <div role="radiogroup" aria-labelledby="lines-label" className="grid grid-cols-2 gap-2">
            {([1, 2] as const).map((n) => (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={settings.maxLines === n}
                onClick={() => onChange("maxLines", n)}
                className={cn(
                  "rounded-lg border px-3 py-2 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  settings.maxLines === n
                    ? "border-gold/70 bg-gold/10 text-gold"
                    : "border-border bg-surface text-muted-foreground hover:text-foreground",
                )}
              >
                {n === 1 ? "1 line" : "Up to 2 lines"}
              </button>
            ))}
          </div>
        </div>
      </Section>

      <Section title="Punctuation">
        <ToggleRow
          id="punctuation"
          label="Automatic punctuation"
          hint="Adds commas, full stops and question marks"
          checked={settings.punctuation}
          onChange={(v) => onChange("punctuation", v)}
        />
        <ToggleRow
          id="fillers"
          label="Remove filler words"
          hint="Drops “um”, “uh” and similar"
          checked={settings.removeFillers}
          onChange={(v) => onChange("removeFillers", v)}
        />
      </Section>

      <Section title="Timestamps">
        <div className="space-y-2">
          <Label htmlFor="ts-precision" className="text-sm font-normal">
            Timing precision
          </Label>
          <Select
            value={settings.timestampPrecision}
            onValueChange={(v) => onChange("timestampPrecision", v as CaptionSettings["timestampPrecision"])}
          >
            <SelectTrigger id="ts-precision" className="h-10 bg-surface">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="sentence">Per caption (sentence level)</SelectItem>
              <SelectItem value="word">Per word (for word highlighting)</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <ToggleRow
          id="show-ts"
          label="Show timestamps in subtitle list"
          checked={settings.showTimestamps}
          onChange={(v) => onChange("showTimestamps", v)}
        />
      </Section>

      <Section title="Speakers">
        <ToggleRow
          id="speakers"
          label="Speaker labels"
          hint="Names who is talking in each caption"
          checked={settings.speakerLabels}
          onChange={(v) => onChange("speakerLabels", v)}
        />
        {settings.speakerLabels && (
          <div className="space-y-2">
            <Label htmlFor="speaker-count" className="text-sm font-normal">
              Number of speakers
            </Label>
            <Select
              value={settings.speakerCount}
              onValueChange={(v) => onChange("speakerCount", v as CaptionSettings["speakerCount"])}
            >
              <SelectTrigger id="speaker-count" className="h-10 bg-surface">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="auto">Detect automatically</SelectItem>
                <SelectItem value="2">2 speakers</SelectItem>
                <SelectItem value="3">3 speakers</SelectItem>
                <SelectItem value="4">4 or more</SelectItem>
              </SelectContent>
            </Select>
          </div>
        )}
      </Section>
    </div>
  );
}
