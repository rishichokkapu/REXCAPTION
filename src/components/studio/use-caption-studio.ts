import { useCallback, useRef, useState } from "react";
import { DEFAULT_CAPTION_SETTINGS, type CaptionSettings, type InputKind, type OutputKind } from "@/lib/caption-settings";
import { SAMPLE_CUES } from "@/lib/sample-data";
import { captionService, ServiceNotConnectedError, type CaptionSource } from "@/lib/services/caption-service";
import type { Cue } from "@/lib/subtitles";

export type GenerateStatus =
  | { state: "idle" }
  | { state: "loading" }
  | { state: "success" }
  | { state: "error"; kind: "not-connected" | "failed"; message: string };

/** Where the cues in the editor came from — demo data is always labelled as such. */
export type CueOrigin = "demo" | "generated";

/** All Caption Studio state in one place so pages stay presentational. */
export function useCaptionStudio() {
  const [input, setInput] = useState<InputKind>("video");
  const [text, setText] = useState("");
  const [files, setFiles] = useState<Record<"audio" | "video", File | null>>({ audio: null, video: null });
  const [language, setLanguage] = useState("auto");
  const [output, setOutput] = useState<OutputKind>("captions");
  const [settings, setSettings] = useState<CaptionSettings>(DEFAULT_CAPTION_SETTINGS);
  const [cues, setCues] = useState<Cue[]>(SAMPLE_CUES);
  const [origin, setOrigin] = useState<CueOrigin>("demo");
  const [status, setStatus] = useState<GenerateStatus>({ state: "idle" });
  const abortRef = useRef<AbortController | null>(null);

  const file = input === "text" ? null : files[input];
  const canGenerate = input === "text" ? text.trim().length > 0 : Boolean(file);

  const setFile = (kind: "audio" | "video", f: File | null) => setFiles((prev) => ({ ...prev, [kind]: f }));

  const updateSetting = <K extends keyof CaptionSettings>(key: K, value: CaptionSettings[K]) =>
    setSettings((s) => ({ ...s, [key]: value }));

  const generate = useCallback(async () => {
    let source: CaptionSource;
    if (input === "text") source = { kind: "text", text };
    else if (file) source = { kind: input, file };
    else return;

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setStatus({ state: "loading" });
    try {
      const result = await captionService.generateCaptions({
        source,
        language,
        settings,
        output,
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      setCues(result);
      setOrigin("generated");
      setStatus({ state: "success" });
    } catch (err) {
      if (controller.signal.aborted) return;
      if (err instanceof ServiceNotConnectedError) {
        setStatus({ state: "error", kind: "not-connected", message: err.message });
      } else {
        setStatus({
          state: "error",
          kind: "failed",
          message: err instanceof Error ? err.message : "Something went wrong. Please try again.",
        });
      }
    }
  }, [input, text, file, language, settings, output]);

  const cancel = () => {
    abortRef.current?.abort();
    setStatus({ state: "idle" });
  };

  // ---- subtitle editing ----
  const updateCue = (id: number, patch: Partial<Omit<Cue, "id">>) =>
    setCues((list) => list.map((c) => (c.id === id ? { ...c, ...patch } : c)));

  const removeCue = (id: number) => setCues((list) => list.filter((c) => c.id !== id));

  const addCueAfter = (id: number | null) =>
    setCues((list) => {
      const nextId = list.reduce((m, c) => Math.max(m, c.id), 0) + 1;
      const idx = id === null ? list.length - 1 : list.findIndex((c) => c.id === id);
      const prev = list[idx];
      const start = prev ? prev.end : 0;
      const fresh: Cue = { id: nextId, start, end: start + 2000, text: "" };
      if (prev?.speaker) fresh.speaker = prev.speaker;
      const copy = [...list];
      copy.splice(idx + 1, 0, fresh);
      return copy;
    });

  const resetDemo = () => {
    setCues(SAMPLE_CUES);
    setOrigin("demo");
    setStatus({ state: "idle" });
  };

  return {
    input,
    setInput,
    text,
    setText,
    files,
    file,
    setFile,
    language,
    setLanguage,
    output,
    setOutput,
    settings,
    updateSetting,
    cues,
    origin,
    status,
    canGenerate,
    generate,
    cancel,
    updateCue,
    removeCue,
    addCueAfter,
    resetDemo,
  };
}
