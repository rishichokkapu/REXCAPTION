import { AlertTriangle, CheckCircle2, Loader2, RotateCcw, Sparkles, X } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";

import { useQueryClient } from "@tanstack/react-query";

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
import { SAMPLE_CUES } from "@/lib/sample-data";
import { accountUsageKey } from "@/hooks/use-account-usage";
import { captionService } from "@/lib/services/caption-service";
import { TranscriptionError } from "@/lib/services/transcription-client";
import { formatDuration } from "@/lib/subtitles";
import {
  TRANSCRIBE_ACCEPT,
  TRANSCRIBE_HINT,
  checkTranscriptionLanguage,
  segmentsToCues,
  validateTranscriptionFile,
  type TranscriptionResult,
} from "@/lib/transcription";

type Status =
  | { state: "idle" }
  | { state: "loading" }
  | { state: "success"; result: TranscriptionResult; fileName: string }
  | { state: "error"; message: string };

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

/** Caption Studio → Audio Transcription. Sends audio to the server only when the user presses Transcribe. */
export function AudioTranscriptionTool() {
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [language, setLanguage] = useState("auto");
  const [status, setStatus] = useState<Status>({ state: "idle" });
  const abortRef = useRef<AbortController | null>(null);
  const { user, ready } = useAuth();
  const queryClient = useQueryClient();
  const signedOut = ready && !user;

  const languageError = checkTranscriptionLanguage(language);
  const loading = status.state === "loading";

  const pickFile = (f: File | null) => {
    if (!f) {
      setFile(null);
      setFileError(null);
      return;
    }
    const problem = validateTranscriptionFile(f);
    setFileError(problem?.message ?? null);
    setFile(problem ? null : f);
  };

  const transcribe = async () => {
    if (!file || languageError) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setStatus({ state: "loading" });
    try {
      const result = await captionService.transcribeAudio({ file, language, signal: controller.signal });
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

  const done = status.state === "success" ? status : null;
  const cues = done ? segmentsToCues(done.result.segments) : SAMPLE_CUES;
  const baseName = done ? done.fileName.replace(/\.[^.]+$/, "") || "transcript" : "transcript";

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Panel title="Upload audio" description="Your audio is sent for transcription only when you press Transcribe.">
        <div className="space-y-5">
          <FileDrop
            accept={TRANSCRIBE_ACCEPT}
            hint={TRANSCRIBE_HINT}
            file={file}
            onFile={pickFile}
            label="Upload audio file"
            error={fileError}
            meta={file && <span>{formatBytes(file.size)}</span>}
          />
          <Field label="Spoken language" htmlFor="audio-lang">
            <LanguageSelect id="audio-lang" value={language} onChange={setLanguage} allowAuto />
          </Field>
          {languageError && (
            <p role="alert" className="text-sm text-destructive">
              {languageError}
            </p>
          )}
          <p className="text-xs text-muted-foreground">
            Speaker labels aren't available with this transcription service yet. Punctuation is added automatically.
          </p>

          {signedOut && <SignInRequired action="transcribe audio" />}
          <div className="flex gap-2">
            <Button
              variant="gold"
              size="lg"
              className="flex-1"
              disabled={!file || Boolean(languageError) || loading || !user}
              aria-busy={loading}
              onClick={transcribe}
            >
              {loading ? <Loader2 className="animate-spin" /> : <Sparkles />}
              {loading ? "Transcribing…" : "Transcribe audio"}
            </Button>
            {loading && (
              <Button variant="subtle" size="lg" onClick={cancel} aria-label="Cancel transcription">
                <X />
              </Button>
            )}
          </div>

          <div aria-live="polite" className="space-y-3">
            {!file && !loading && <p className="text-xs text-muted-foreground">Choose an audio file to start.</p>}
            {loading && (
              <p className="text-xs text-muted-foreground">Uploading and transcribing. Longer files can take up to a minute.</p>
            )}
            {status.state === "error" && (
              <div role="alert" className="flex items-start gap-3 rounded-xl border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm">
                <AlertTriangle className="mt-0.5 size-4 shrink-0 text-destructive" />
                <div className="flex-1 space-y-2">
                  <p className="font-medium text-foreground">Couldn't transcribe this audio</p>
                  <p className="text-muted-foreground">{status.message}</p>
                  {file && (
                    <Button variant="subtle" size="sm" onClick={transcribe}>
                      <RotateCcw /> Try again
                    </Button>
                  )}
                </div>
              </div>
            )}
            {done && (
              <p role="status" className="flex items-center gap-2 text-sm text-success">
                <CheckCircle2 className="size-4" /> Transcription complete.
              </p>
            )}
          </div>
        </div>
      </Panel>

      <Panel
        title={done ? "Transcript" : "Result"}
        description={
          done
            ? `${done.fileName} · ${done.result.language.name}${
                done.result.duration ? ` · ${formatDuration(done.result.duration * 1000)}` : ""
              }`
            : "This is a sample. Your real transcript will replace it."
        }
        action={done ? <SampleBadge label="Real transcript" /> : <SampleBadge />}
      >
        <div className="space-y-5">
          {done && (
            <div className="space-y-2">
              <p className="text-xs uppercase tracking-wider text-muted-foreground">Full text</p>
              <p className="rounded-xl border border-border bg-surface p-4 leading-relaxed text-foreground">{done.result.text}</p>
            </div>
          )}
          <div className="space-y-2">
            {done && (
              <p className="text-xs uppercase tracking-wider text-muted-foreground">
                Timed segments · {done.result.segments.length}
              </p>
            )}
            {cues.length > 0 ? (
              <CueList cues={cues} />
            ) : (
              <p className="text-sm text-muted-foreground">No timed segments were returned for this audio.</p>
            )}
          </div>
          {done && cues.length > 0 && <ExportActions cues={cues} settings={EXPORT_SETTINGS} baseName={baseName} />}
        </div>
      </Panel>
    </div>
  );
}
