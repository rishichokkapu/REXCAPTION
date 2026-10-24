import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, AudioLines, Captions, Download, FileText, Languages, Palette } from "lucide-react";

import heroImage from "@/assets/hero-waveform.jpg";
import { Button } from "@/components/ui/button";
import { CaptionPreview } from "@/components/editor/CaptionPreview";
import { SampleBadge } from "@/components/common/NotConnectedNotice";
import { useSamplePlayback } from "@/hooks/use-sample-playback";
import { DEFAULT_CAPTION_STYLE } from "@/lib/caption-style";
import { GLOBAL_LANGUAGES, PRIORITY_INDIAN } from "@/lib/languages";
import { SAMPLE_CUES } from "@/lib/sample-data";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Auto Caption Writer AI — Captions for every Indian language" },
      {
        name: "description",
        content:
          "Write captions, transcribe audio, subtitle videos and translate into Telugu, Hindi, Tamil and 50+ languages.",
      },
      { property: "og:title", content: "Auto Caption Writer AI" },
      {
        property: "og:description",
        content: "Captions, transcripts and multilingual subtitles — built first for Indian languages.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const FEATURES = [
  { icon: Captions, title: "Caption Studio", text: "Text captions, audio transcripts, video subtitles and paragraph write-ups.", to: "/studio" },
  { icon: Languages, title: "Translation", text: "Translate subtitles into many languages with every timestamp kept intact.", to: "/translate" },
  { icon: Palette, title: "Caption Editor", text: "Fonts, colours, animations, positioning and word-by-word highlighting.", to: "/editor" },
  { icon: Download, title: "Export Studio", text: "SRT and VTT files, plus video export with resolution, FPS and quality.", to: "/export" },
] as const;

const STEPS = [
  { n: "01", icon: AudioLines, title: "Add your media", text: "Upload a video or audio file, or paste your text." },
  { n: "02", icon: FileText, title: "Get captions", text: "Choose the spoken language and generate captions." },
  { n: "03", icon: Palette, title: "Style & export", text: "Make it yours, translate, and download." },
];

function Index() {
  const { cue, activeWord } = useSamplePlayback(SAMPLE_CUES);

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <img
          src={heroImage}
          alt=""
          width={1600}
          height={912}
          className="absolute inset-0 size-full object-cover opacity-80"
        />
        <div className="absolute inset-0 bg-fade-left" />
        <div className="absolute inset-0 bg-background/50 md:hidden" />
        <div className="absolute inset-x-0 bottom-0 h-40 bg-fade-bottom" />

        <div className="relative mx-auto max-w-7xl px-4 pb-24 pt-20 sm:px-6 md:pb-32 md:pt-28">
          <div className="max-w-2xl space-y-7">
            <p className="text-sm tracking-wide text-gold">
              తెలుగు · हिन्दी · தமிழ் · ಕನ್ನಡ · മലയാളം · বাংলা
            </p>
            <h1 className="font-display text-5xl leading-[0.98] text-foreground sm:text-6xl md:text-7xl lg:text-8xl">
              Captions that speak <em className="text-gold-gradient">your language.</em>
            </h1>
            <p className="max-w-xl text-lg text-muted-foreground">
              Write captions, transcribe audio, subtitle videos and translate them — designed first for
              India's languages, ready for the world's.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button variant="gold" size="xl" asChild>
                <Link to="/studio">
                  Get Started <ArrowRight />
                </Link>
              </Button>
              <Button variant="goldOutline" size="xl" asChild>
                <Link to="/editor">Try the editor</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Live style preview */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid items-center gap-10 rounded-3xl border border-border bg-panel p-5 shadow-panel md:grid-cols-[1.4fr_1fr] md:p-8">
          <CaptionPreview style={DEFAULT_CAPTION_STYLE} text={cue.text} activeWord={activeWord} cueKey={cue.id} />
          <div className="space-y-4">
            <SampleBadge />
            <h2 className="font-display text-3xl text-foreground md:text-4xl">Word-by-word, perfectly in sync.</h2>
            <p className="text-muted-foreground">
              Highlight each word as it's spoken, pick from creator-ready fonts, and animate captions the way
              short-form audiences expect.
            </p>
            <Button variant="link" className="px-0 text-gold" asChild>
              <Link to="/editor">
                Open Caption Editor <ArrowRight />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-7xl px-4 pt-24 sm:px-6">
        <div className="mb-10 max-w-xl space-y-3">
          <p className="font-mono text-xs uppercase tracking-[0.3em] text-gold">Everything in one studio</p>
          <h2 className="font-display text-4xl text-foreground md:text-5xl">From raw footage to finished subtitles.</h2>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((f) => (
            <Link
              key={f.to}
              to={f.to}
              className="group flex flex-col gap-4 rounded-2xl border border-border bg-surface p-6 transition-colors hover:border-gold/50"
            >
              <span className="grid size-11 place-items-center rounded-xl border border-gold/30 bg-gold/10">
                <f.icon className="size-5 text-gold" />
              </span>
              <h3 className="text-lg font-semibold text-foreground">{f.title}</h3>
              <p className="flex-1 text-sm text-muted-foreground">{f.text}</p>
              <span className="flex items-center gap-1 text-sm text-gold opacity-80 transition-opacity group-hover:opacity-100">
                Open <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Languages */}
      <section className="mx-auto max-w-7xl px-4 pt-24 sm:px-6">
        <div className="rounded-3xl border border-border bg-panel p-8 md:p-12">
          <div className="grid gap-10 md:grid-cols-[1fr_1.4fr]">
            <div className="space-y-3">
              <p className="font-mono text-xs uppercase tracking-[0.3em] text-gold">Indian languages first</p>
              <h2 className="font-display text-4xl text-foreground">Built for Bharat, ready for the world.</h2>
              <p className="text-muted-foreground">
                Twelve Indian languages are front and centre, with {GLOBAL_LANGUAGES.length}+ global
                languages alongside.
              </p>
            </div>
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {PRIORITY_INDIAN.map((l) => (
                  <div key={l.code} className="rounded-xl border border-gold/20 bg-gold/5 px-4 py-3">
                    <p className="text-lg text-foreground">{l.native}</p>
                    <p className="text-xs text-muted-foreground">{l.name}</p>
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap gap-2">
                {GLOBAL_LANGUAGES.filter((l) => l.priority).map((l) => (
                  <span key={l.code} className="rounded-full border border-border px-3 py-1 text-sm text-muted-foreground">
                    {l.name}
                  </span>
                ))}
                <span className="rounded-full border border-border px-3 py-1 text-sm text-gold">+ many more</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Steps */}
      <section className="mx-auto max-w-7xl px-4 pt-24 sm:px-6">
        <div className="grid gap-6 md:grid-cols-3">
          {STEPS.map((s) => (
            <div key={s.n} className="space-y-3 border-t border-gold/30 pt-6">
              <div className="flex items-center justify-between">
                <span className="font-mono text-sm text-gold">{s.n}</span>
                <s.icon className="size-5 text-muted-foreground" />
              </div>
              <h3 className="font-display text-2xl text-foreground">{s.title}</h3>
              <p className="text-sm text-muted-foreground">{s.text}</p>
            </div>
          ))}
        </div>
        <div className="mt-16 flex flex-col items-center gap-5 text-center">
          <h2 className="font-display text-4xl text-foreground md:text-5xl">
            Ready to <span className="text-gold-gradient">caption</span>?
          </h2>
          <Button variant="gold" size="xl" asChild>
            <Link to="/studio">
              Get Started <ArrowRight />
            </Link>
          </Button>
        </div>
      </section>
    </>
  );
}
