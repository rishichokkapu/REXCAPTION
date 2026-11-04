import { AlertTriangle, CheckCircle2, Film, Loader2, RotateCcw, Sparkles, X } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";

import { useAuth } from "@/components/auth/AuthProvider";
import { SignInRequired } from "@/components/auth/SignInRequired";
import { CueList } from "@/components/common/CueList";
import { FileDrop } from "@/components/common/FileDrop";
import { LanguageSelect } from "@/components/common/LanguageSelect";
import { SampleBadge } from "@/components/common/NotConnectedNotice";
import { Panel } from "@/components/common/Panel";
import { ExportActions } from "@/components/studio/ExportActions";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { DEFAULT_CAPTION_SETTINGS, formatBytes } from "@/lib/caption-settings";
import { readVideoDuration } from "@/lib/media/extract-video-audio";
import { accountUsageKey, useAccountUsage } from "@/hooks/use-account-usage";
import { captionService } from "@/lib/services/caption-service";
import { TranscriptionError } from "@/lib/services/transcription-client";
import type { VideoCaptionResult, VideoStage } from "@/lib/services/video-caption-client";
import { formatDuration, type Cue } from "@/lib/subtitles";
import { checkTranscriptionLanguage, segmentsToCues } from "@/lib/transcription";
import { VIDEO_ACCEPT, VIDEO_HINT, validateVideoDuration, validateVideoFile } from "@/lib/video-captions";

type Status =
  | { state: "idle" }
  | { state: "loading"; stage: VideoStage }
  | { state: "success"; result: VideoCaptionResult; fileName: string }
  | { state: "error"; message: string };

const STAGE_TEXT: Record<VideoStage, string> = {
  checking: "Checking the video…",
  extracting: "Extracting the sound from your video…",
  transcribing: "Transcribing the speech. Longer videos can take up to a minute…",
};
const STAGE_BUTTON: Record<VideoStage, string> = {
  checking: "Checking video…",
  extracting: "Extracting audio…",
  transcribing: "Transcribing…",
};

const EXPORT_SETTINGS = { ...DEFAULT_CAPTION_SETTINGS, speakerLabels: false };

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

/** Caption Studio → Video Captions. The video is processed only when the user presses Generate. */
export function VideoCaptionsTool() {
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [videoLength, setVideoLength] = useState<number | null>(null);
  const [language, setLanguage] = useState("auto");
  const [status, setStatus] = useState<Status>({ state: "idle" });
  const abortRef = useRef<AbortController | null>(null);
  const pickRef = useRef(0);
  const { user, ready } = useAuth();
  const queryClient = useQueryClient();
  const usage = useAccountUsage(user?.id);
  const allowance = usage.data?.allowance ?? null;
  const signedOut = ready && !user;
  const outOfVideos = Boolean(allowance && !allowance.unlimited && allowance.remaining <= 0);

  const languageError = checkTranscriptionLanguage(language);
  const loading = status.state === "loading";

  const pickFile = (f: File | null) => {
    const pick = ++pickRef.current;
    abortRef.current?.abort();
    setStatus({ state: "idle" });
    setVideoLength(null);
    if (!f) {
      setFile(null);
      setFileError(null);
      return;
    }
    const problem = validateVideoFile(f);
    setFileError(problem?.message ?? null);
    setFile(problem ? null : f);
    if (problem) return;
    void readVideoDuration(f).then((seconds) => {
      if (pick !== pickRef.current) return;
      setVideoLength(seconds);
      const tooLong = validateVideoDuration(seconds);
      if (tooLong) {
        setFileError(tooLong.message);
        setFile(null);
      }
    });
  };

  const generate = async () => {
    if (!file || languageError) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setStatus({ state: "loading", stage: "checking" });
    try {
      const result = await captionService.captionVideo({
        file,
        language,
        signal: controller.signal,
        onStage: (stage) => !controller.signal.aborted && setStatus({ state: "loading", stage }),
      });
      if (controller.signal.aborted) return;
      setStatus({ state: "success", result, fileName: file.name });
    } catch (err) {
      if (controller.signal.aborted) return;
      const message =
        err instanceof TranscriptionError || err instanceof Error ? err.message : "Something went wrong. Please try again.";
      setStatus({ state: "error", message });
    } finally {
      void queryClient.invalidateQueries({ queryKey: accountUsageKey(user?.id) });
    }
  };

  const cancel = () => {
    abortRef.current?.abort();
    setStatus({ state: "idle" });
  };

  useEffect(() => () => abortRef.current?.abort(), []);

  const done = status.state === "success" ? status : null;
  const cues = done ? segmentsToCues(done.result.segments) : [];
  const baseName = done ? done.fileName.replace(/\.[^.]+$/, "") || "captions" : "captions";

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Panel title="Upload video" description="Your video stays on this device. Only its sound is sent for transcription when you press Generate.">
        <div className="space-y-5">
          <FileDrop
            accept={VIDEO_ACCEPT}
            hint={VIDEO_HINT}
            file={file}
            onFile={pickFile}
            label="Upload video file"
            error={fileError}
            meta={
              file && (
                <span>
                  {formatBytes(file.size)}
                  {videoLength != null && ` · ${formatDuration(videoLength * 1000)}`}
                </span>
              )
            }
          />
          <Field label="Spoken language" htmlFor="video-lang">
            <LanguageSelect id="video-lang" value={language} onChange={setLanguage} allowAuto />
          </Field>
          {languageError && (
            <p role="alert" className="text-sm text-destructive">
              {languageError}
            </p>
          )}
          <p className="text-xs text-muted-foreground">
            Speaker labels aren't available with this transcription service yet. Punctuation is added automatically.
          </p>

          {signedOut && <SignInRequired action="caption videos" />}
          {user && allowance && (
            <p className="text-sm text-muted-foreground" data-testid="videos-left">
              {allowance.unlimited ? (
                <>Unlimited videos (owner account)</>
              ) : (
                <>
                  <span className="font-semibold text-gold">{allowance.remaining}</span> of {allowance.limit} free videos left ·{" "}
                  <Link to="/account" className="text-gold hover:underline">
                    My account
                  </Link>
                </>
              )}
            </p>
          )}
          {outOfVideos && (
            <p role="status" className="rounded-xl border border-gold/25 bg-gold/5 px-4 py-3 text-sm text-muted-foreground">
              You've used all {allowance?.limit} free videos on this account. Audio Transcription is still available.
            </p>
          )}
          <div className="flex gap-2">
            <Button
              variant="gold"
              size="lg"
              className="flex-1"
              disabled={!file || Boolean(languageError) || loading || !user || outOfVideos}
              aria-busy={loading}
              onClick={generate}
            >
              {loading ? <Loader2 className="animate-spin" /> : <Sparkles />}
              {status.state === "loading" ? STAGE_BUTTON[status.stage] : "Generate video captions"}
            </Button>
            {loading && (
              <Button variant="subtle" size="lg" onClick={cancel} aria-label="Cancel video captioning">
                <X />
              </Button>
            )}
          </div>

          <div aria-live="polite" className="space-y-3">
            {!file && !loading && <p className="text-xs text-muted-foreground">Choose a video to start.</p>}
            {status.state === "loading" && <p className="text-xs text-muted-foreground">{STAGE_TEXT[status.stage]}</p>}
            {status.state === "error" && (
              <div role="alert" className="flex items-start gap-3 rounded-xl border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm">
                <AlertTriangle className="mt-0.5 size-4 shrink-0 text-destructive" />
                <div className="flex-1 space-y-2">
                  <p className="font-medium text-foreground">Couldn't caption this video</p>
                  <p className="text-muted-foreground">{status.message}</p>
                  {file && (
                    <Button variant="subtle" size="sm" onClick={generate}>
                      <RotateCcw /> Try again
                    </Button>
                  )}
                </div>
              </div>
            )}
            {done && (
              <p role="status" className="flex items-center gap-2 text-sm text-success">
                <CheckCircle2 className="size-4" /> Video captions ready — {done.result.segments.length} timed lines.
              </p>
            )}
          </div>
        </div>
      </Panel>

      <Panel
        title={done ? "Video captions" : "Result"}
        description={
          done
            ? `${done.fileName} · ${done.result.language.name}${
                done.result.videoDuration ? ` · ${formatDuration(done.result.videoDuration * 1000)}` : ""
              }`
            : "Your real captions will appear here after processing."
        }
        action={done ? <SampleBadge label="Real captions" /> : undefined}
      >
        <div className="space-y-5">
          {file ? (
            <VideoPreview file={file} cues={cues} />
          ) : (
            <div className="grid aspect-video place-items-center rounded-xl border border-dashed border-border bg-surface text-center">
              <div className="space-y-2 px-6">
                <Film className="mx-auto size-6 text-gold" />
                <p className="text-sm text-muted-foreground">Upload a video to preview it here with its captions.</p>
              </div>
            </div>
          )}

          {done && (
            <>
              <div className="space-y-2">
                <p className="text-xs uppercase tracking-wider text-muted-foreground">Full text</p>
                <p className="rounded-xl border border-border bg-surface p-4 leading-relaxed text-foreground">{done.result.text}</p>
              </div>
              {cues.length === 0 && <p className="text-sm text-muted-foreground">No timed lines were returned for this video.</p>}
              {cues.length > 0 && <ExportActions cues={cues} settings={EXPORT_SETTINGS} baseName={baseName} />}
            </>
          )}
          {!done && file && (
            <p className="text-xs text-muted-foreground">Press “Generate video captions” to create timed captions for this video.</p>
          )}
        </div>
      </Panel>
    </div>
  );
}

/** Plays the user's own video with the generated captions shown in time with it. */
function VideoPreview({ file, cues }: { file: File; cues: Cue[] }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [timeMs, setTimeMs] = useState(0);

  useEffect(() => {
    const next = URL.createObjectURL(file);
    setUrl(next);
    setTimeMs(0);
    return () => URL.revokeObjectURL(next);
  }, [file]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    let frame = 0;
    const sync = () => setTimeMs(video.currentTime * 1000);
    const loop = () => {
      sync();
      frame = requestAnimationFrame(loop);
    };
    const onPlay = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(loop);
    };
    const onStop = () => {
      cancelAnimationFrame(frame);
      sync();
    };
    video.addEventListener("play", onPlay);
    video.addEventListener("pause", onStop);
    video.addEventListener("ended", onStop);
    video.addEventListener("seeked", sync);
    video.addEventListener("timeupdate", sync);
    return () => {
      cancelAnimationFrame(frame);
      video.removeEventListener("play", onPlay);
      video.removeEventListener("pause", onStop);
      video.removeEventListener("ended", onStop);
      video.removeEventListener("seeked", sync);
      video.removeEventListener("timeupdate", sync);
    };
  }, [url]);

  const active = cues.find((c) => timeMs >= c.start && timeMs < c.end) ?? null;

  const seek = (cue: Cue) => {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = cue.start / 1000 + 0.01;
    setTimeMs(cue.start + 10);
  };

  return (
    <div className="space-y-4">
      <div className="relative overflow-hidden rounded-xl border border-border bg-background">
        {url && (
          <video ref={videoRef} src={url} controls playsInline preload="metadata" className="block aspect-video w-full bg-background" aria-label="Your video" />
        )}
        {active && (
          <div className="pointer-events-none absolute inset-x-0 bottom-14 flex justify-center px-6">
            <p
              data-testid="video-caption-overlay"
              className="max-w-[90%] rounded-md bg-background/80 px-3 py-1.5 text-center text-base font-semibold leading-snug text-foreground shadow-lg sm:text-lg"
            >
              {active.text}
            </p>
          </div>
        )}
      </div>
      {cues.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs uppercase tracking-wider text-muted-foreground">
            Timed lines · {cues.length} · select a line to jump the video there
          </p>
          <CueList cues={cues} activeId={active?.id ?? null} onSelect={seek} />
        </div>
      )}
    </div>
  );
}
