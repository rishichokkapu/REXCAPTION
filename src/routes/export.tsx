import { createFileRoute } from "@tanstack/react-router";
import { Download, FileText, Film } from "lucide-react";
import { useMemo, useState } from "react";

import { NotConnectedNotice, SampleBadge } from "@/components/common/NotConnectedNotice";
import { PageHeader } from "@/components/common/PageHeader";
import { Panel } from "@/components/common/Panel";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { SAMPLE_CUES } from "@/lib/sample-data";
import { toSRT, toVTT } from "@/lib/subtitles";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/export")({
  head: () => ({
    meta: [
      { title: "Export Studio — Auto Caption Writer AI" },
      {
        name: "description",
        content: "Export SRT and VTT subtitle files and choose video export resolution, FPS, quality and compression.",
      },
      { property: "og:title", content: "Export Studio — Auto Caption Writer AI" },
      {
        property: "og:description",
        content: "SRT, VTT and captioned video export settings.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ExportPage,
});

const RESOLUTIONS = [
  { id: "720p", label: "720p HD", px: "1280×720", mbps: 5 },
  { id: "1080p", label: "1080p Full HD", px: "1920×1080", mbps: 8 },
  { id: "1440p", label: "1440p 2K", px: "2560×1440", mbps: 16 },
  { id: "2160p", label: "4K Ultra HD", px: "3840×2160", mbps: 35 },
  { id: "vertical", label: "Vertical 1080p", px: "1080×1920", mbps: 8 },
];
const FPS = ["24", "25", "30", "60"];
const CODECS = [
  { id: "h264", label: "H.264 (MP4)", factor: 1, note: "Plays everywhere" },
  { id: "h265", label: "H.265 / HEVC", factor: 0.6, note: "Smaller files" },
  { id: "vp9", label: "VP9 (WEBM)", factor: 0.65, note: "Great for web" },
];
const SAMPLE_DURATION_S = 612; // matches the sample project

function downloadText(filename: string, content: string, mime: string) {
  const url = URL.createObjectURL(new Blob([content], { type: mime }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function ExportPage() {
  const [format, setFormat] = useState<"srt" | "vtt">("srt");
  const [resolution, setResolution] = useState("1080p");
  const [fps, setFps] = useState("30");
  const [quality, setQuality] = useState(80);
  const [codec, setCodec] = useState("h264");
  const [burnIn, setBurnIn] = useState(true);

  const fileText = format === "srt" ? toSRT(SAMPLE_CUES) : toVTT(SAMPLE_CUES);

  const estimateMb = useMemo(() => {
    const res = RESOLUTIONS.find((r) => r.id === resolution)!;
    const c = CODECS.find((x) => x.id === codec)!;
    const fpsFactor = Number(fps) >= 50 ? 1.5 : 1;
    const mbps = res.mbps * c.factor * fpsFactor * (0.4 + (quality / 100) * 0.8);
    return Math.round((mbps * SAMPLE_DURATION_S) / 8);
  }, [resolution, codec, fps, quality]);

  return (
    <>
      <PageHeader
        eyebrow="Export Studio"
        title={
          <>
            Ship it, <em className="text-gold-gradient">your way.</em>
          </>
        }
        description="Download subtitle files or prepare a captioned video export."
      />
      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-10 sm:px-6 lg:grid-cols-2">
        {/* Subtitles */}
        <Panel title="Subtitle file" description="Standard formats for YouTube, Instagram, players and editors." action={<SampleBadge label="Sample subtitles" />}>
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-3">
              {(
                [
                  { id: "srt", title: "SRT", text: "SubRip · most widely supported" },
                  { id: "vtt", title: "VTT", text: "WebVTT · for web players" },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFormat(f.id)}
                  aria-pressed={format === f.id}
                  className={cn(
                    "flex flex-col items-start gap-1 rounded-xl border p-4 text-left transition-colors",
                    format === f.id ? "border-gold/70 bg-gold/10" : "border-border bg-surface hover:border-gold/40",
                  )}
                >
                  <span className="flex items-center gap-2 font-mono text-lg text-foreground">
                    <FileText className="size-4 text-gold" />.{f.title.toLowerCase()}
                  </span>
                  <span className="text-xs text-muted-foreground">{f.text}</span>
                </button>
              ))}
            </div>
            <pre className="max-h-72 overflow-auto rounded-xl border border-border bg-background p-4 font-mono text-xs leading-relaxed text-muted-foreground">
              {fileText}
            </pre>
            <Button
              variant="gold"
              size="lg"
              className="w-full"
              onClick={() =>
                downloadText(`sample-captions.${format}`, fileText, format === "srt" ? "application/x-subrip" : "text/vtt")
              }
            >
              <Download /> Download sample .{format}
            </Button>
            <p className="text-xs text-muted-foreground">
              This downloads the sample subtitles shown above. Your own captions will export here once generation is connected.
            </p>
          </div>
        </Panel>

        {/* Video */}
        <Panel title="Video export" description="Captions burned into your video.">
          <div className="space-y-6">
            <div className="space-y-2.5">
              <Label className="text-xs uppercase tracking-wider text-muted-foreground">Resolution</Label>
              <div className="grid gap-2 sm:grid-cols-2">
                {RESOLUTIONS.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setResolution(r.id)}
                    aria-pressed={resolution === r.id}
                    className={cn(
                      "flex items-center justify-between rounded-lg border px-3 py-2.5 text-sm transition-colors",
                      resolution === r.id ? "border-gold/70 bg-gold/10 text-gold" : "border-border bg-surface text-foreground hover:border-gold/40",
                    )}
                  >
                    {r.label}
                    <span className="font-mono text-[11px] text-muted-foreground">{r.px}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label className="text-xs uppercase tracking-wider text-muted-foreground">Frame rate</Label>
                <Select value={fps} onValueChange={setFps}>
                  <SelectTrigger className="h-10 bg-surface">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {FPS.map((f) => (
                      <SelectItem key={f} value={f}>
                        {f} FPS
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label className="text-xs uppercase tracking-wider text-muted-foreground">Compression</Label>
                <Select value={codec} onValueChange={setCodec}>
                  <SelectTrigger className="h-10 bg-surface">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CODECS.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.label} <span className="text-muted-foreground">· {c.note}</span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <Label className="text-xs uppercase tracking-wider text-muted-foreground">Quality</Label>
                <span className="font-mono text-xs text-gold">
                  {quality}% · {quality >= 85 ? "Maximum" : quality >= 60 ? "High" : quality >= 35 ? "Balanced" : "Small file"}
                </span>
              </div>
              <Slider value={[quality]} min={10} max={100} onValueChange={([v = 0]) => setQuality(v)} />
            </div>

            <label className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-border bg-surface px-4 py-3 text-sm">
              Burn captions into video
              <Switch checked={burnIn} onCheckedChange={setBurnIn} />
            </label>

            <div className="flex items-center justify-between rounded-xl border border-border bg-surface-raised px-4 py-3">
              <span className="text-sm text-muted-foreground">Estimated size (10:12 sample)</span>
              <span className="font-mono text-lg text-gold">~{estimateMb >= 1000 ? `${(estimateMb / 1000).toFixed(1)} GB` : `${estimateMb} MB`}</span>
            </div>

            <NotConnectedNotice>
              Video rendering isn't connected yet, so video export is turned off. Your settings here are ready for when it is.
            </NotConnectedNotice>
            <Button variant="gold" size="lg" className="w-full" disabled>
              <Film /> Export video
            </Button>
          </div>
        </Panel>
      </div>
    </>
  );
}
