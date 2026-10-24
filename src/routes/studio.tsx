import { createFileRoute } from "@tanstack/react-router";
import { AudioLines, FileText, Sparkles, Type, Video } from "lucide-react";
import { useState, type ReactNode } from "react";

import { CueList } from "@/components/common/CueList";
import { FileDrop } from "@/components/common/FileDrop";
import { LanguageSelect } from "@/components/common/LanguageSelect";
import { NotConnectedNotice, SampleBadge } from "@/components/common/NotConnectedNotice";
import { PageHeader } from "@/components/common/PageHeader";
import { Panel } from "@/components/common/Panel";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { SAMPLE_CUES, SAMPLE_PARAGRAPH, SAMPLE_TEXT_CAPTIONS } from "@/lib/sample-data";
import { captionService } from "@/lib/services/caption-service";
import { runService } from "@/lib/services/run-service";

export const Route = createFileRoute("/studio")({
  head: () => ({
    meta: [
      { title: "Caption Studio — Auto Caption Writer AI" },
      {
        name: "description",
        content: "Generate captions from text, transcribe audio, caption videos and turn audio into paragraphs.",
      },
      { property: "og:title", content: "Caption Studio — Auto Caption Writer AI" },
      {
        property: "og:description",
        content: "Text-to-caption, audio transcription, video captions and audio-to-paragraph in one place.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: StudioPage,
});

const TABS = [
  { id: "text", label: "Text to Caption", icon: Type },
  { id: "audio", label: "Audio Transcription", icon: AudioLines },
  { id: "video", label: "Video Captions", icon: Video },
  { id: "paragraph", label: "Audio to Paragraph", icon: FileText },
] as const;

function StudioPage() {
  return (
    <>
      <PageHeader
        eyebrow="Caption Studio"
        title={
          <>
            Turn anything into <em className="text-gold-gradient">captions.</em>
          </>
        }
        description="Pick a tool, add your content and choose the language. Results will appear on the right."
      />
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <Tabs defaultValue="text" className="gap-8">
          <TabsList className="h-auto w-full flex-wrap justify-start gap-1 bg-surface p-1.5 md:w-fit">
            {TABS.map((t) => (
              <TabsTrigger
                key={t.id}
                value={t.id}
                className="gap-2 px-4 py-2 data-[state=active]:bg-accent data-[state=active]:text-gold"
              >
                <t.icon className="size-4" />
                {t.label}
              </TabsTrigger>
            ))}
          </TabsList>

          <TabsContent value="text">
            <TextToCaption />
          </TabsContent>
          <TabsContent value="audio">
            <MediaTool
              kind="audio"
              accept="audio/*"
              hint="MP3, WAV, M4A, AAC · up to 500 MB"
              action="Transcribe audio"
              onRun={(file, language) => captionService.transcribeAudio({ file, language })}
              output={<CueList cues={SAMPLE_CUES} />}
            />
          </TabsContent>
          <TabsContent value="video">
            <MediaTool
              kind="video"
              accept="video/*"
              hint="MP4, MOV, MKV, WEBM · up to 2 GB"
              action="Generate video captions"
              onRun={(file, language) => captionService.captionVideo({ file, language })}
              output={<CueList cues={SAMPLE_CUES} />}
            />
          </TabsContent>
          <TabsContent value="paragraph">
            <MediaTool
              kind="audio"
              accept="audio/*,video/*"
              hint="Audio or video · speech is written as clean paragraphs"
              action="Convert to paragraph"
              onRun={(file, language) => captionService.audioToParagraph({ file, language })}
              output={
                <p className="rounded-xl border border-border bg-surface p-5 leading-relaxed text-foreground">
                  {SAMPLE_PARAGRAPH}
                </p>
              }
            />
          </TabsContent>
        </Tabs>
      </div>
    </>
  );
}

function Field({ label, htmlFor, children }: { label: string; htmlFor?: string; children: ReactNode }) {
  return (
    <div className="space-y-2">
      <Label htmlFor={htmlFor} className="text-xs uppercase tracking-wider text-muted-foreground">
        {label}
      </Label>
      {children}
    </div>
  );
}

function TextToCaption() {
  const [text, setText] = useState("");
  const [language, setLanguage] = useState("te");
  const [tone, setTone] = useState("engaging");
  const [count, setCount] = useState("3");

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Panel title="Your content" description="Describe your post, paste a script, or add key points.">
        <div className="space-y-5">
          <Field label="Text" htmlFor="caption-text">
            <Textarea
              id="caption-text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="e.g. Reel of my grandmother making Hyderabadi biryani for Sunday lunch…"
              className="min-h-40 bg-surface"
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Language" htmlFor="caption-lang">
              <LanguageSelect id="caption-lang" value={language} onChange={setLanguage} />
            </Field>
            <Field label="Tone">
              <Select value={tone} onValueChange={setTone}>
                <SelectTrigger className="h-10 bg-surface">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {["engaging", "professional", "funny", "emotional", "minimal"].map((t) => (
                    <SelectItem key={t} value={t} className="capitalize">
                      {t}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Variations">
              <Select value={count} onValueChange={setCount}>
                <SelectTrigger className="h-10 bg-surface">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {["1", "3", "5"].map((n) => (
                    <SelectItem key={n} value={n}>
                      {n}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          </div>
          <NotConnectedNotice />
          <Button
            variant="gold"
            size="lg"
            className="w-full"
            disabled={!text.trim()}
            onClick={() =>
              runService(() =>
                captionService.generateTextCaptions({ text, language, tone, count: Number(count) }),
              )
            }
          >
            <Sparkles /> Generate captions
          </Button>
        </div>
      </Panel>

      <Panel title="Captions" action={<SampleBadge />}>
        <ul className="space-y-3">
          {SAMPLE_TEXT_CAPTIONS.map((c, i) => (
            <li key={i} className="flex gap-4 rounded-xl border border-border bg-surface p-4">
              <span className="font-mono text-xs text-gold">{String(i + 1).padStart(2, "0")}</span>
              <p className="text-foreground">{c}</p>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}

interface MediaToolProps {
  kind: "audio" | "video";
  accept: string;
  hint: string;
  action: string;
  onRun: (file: File, language: string) => Promise<unknown>;
  output: ReactNode;
}

function MediaTool({ kind, accept, hint, action, onRun, output }: MediaToolProps) {
  const [file, setFile] = useState<File | null>(null);
  const [language, setLanguage] = useState("auto");
  const [speakers, setSpeakers] = useState(false);
  const [punctuation, setPunctuation] = useState(true);

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Panel title={kind === "video" ? "Upload video" : "Upload audio"} description="Your file stays on this device for now.">
        <div className="space-y-5">
          <FileDrop accept={accept} hint={hint} file={file} onFile={setFile} />
          <Field label="Spoken language" htmlFor={`${kind}-lang`}>
            <LanguageSelect id={`${kind}-lang`} value={language} onChange={setLanguage} allowAuto />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <ToggleRow label="Identify speakers" checked={speakers} onChange={setSpeakers} />
            <ToggleRow label="Auto punctuation" checked={punctuation} onChange={setPunctuation} />
          </div>
          <NotConnectedNotice />
          <Button
            variant="gold"
            size="lg"
            className="w-full"
            disabled={!file}
            onClick={() => file && runService(() => onRun(file, language))}
          >
            <Sparkles /> {action}
          </Button>
        </div>
      </Panel>
      <Panel title="Result" action={<SampleBadge />}>
        {output}
      </Panel>
    </div>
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
