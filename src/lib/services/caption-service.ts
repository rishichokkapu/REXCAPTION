/**
 * Contract for the AI caption backend. The UI only talks to this interface,
 * so real providers can be dropped in without touching pages.
 *
 * Connected: audio transcription (server endpoint /api/transcribe-audio → Groq Whisper) and
 * video captions (sound extracted in the browser, then sent to the same endpoint).
 * Everything else still rejects with ServiceNotConnectedError and pages show sample previews.
 */
import type { CaptionSettings, OutputKind } from "../caption-settings";
import type { Cue } from "../subtitles";
import { segmentsToCues, type TranscriptionResult } from "../transcription";
import { requestTranscription } from "./transcription-client";
import { captionVideoFile, type VideoCaptionRequest, type VideoCaptionResult } from "./video-caption-client";

export interface TextCaptionRequest {
  text: string;
  language: string;
  tone: string;
  count: number;
}

export interface MediaRequest {
  file: File;
  language: string; // "auto" for detection
  signal?: AbortSignal;
}

export interface TranslateRequest {
  cues: Cue[];
  sourceLanguage: string;
  targetLanguages: string[];
}

export type CaptionSource =
  | { kind: "text"; text: string }
  | { kind: "audio" | "video"; file: File };

export interface GenerateCaptionsRequest {
  source: CaptionSource;
  /** BCP-47 code or "auto" for detection. */
  language: string;
  settings: CaptionSettings;
  output: OutputKind;
  signal?: AbortSignal;
}

export interface CaptionService {
  /** True only when every feature has a real provider. */
  readonly connected: boolean;
  /** Caption Studio entry point: returns timed cues for any input kind. */
  generateCaptions(req: GenerateCaptionsRequest): Promise<Cue[]>;
  generateTextCaptions(req: TextCaptionRequest): Promise<string[]>;
  /** Real: uploads the audio to the server and returns transcript, language and timed segments. */
  transcribeAudio(req: MediaRequest): Promise<TranscriptionResult>;
  /** Real: extracts the video's sound, transcribes it and returns timestamps matching the original video. */
  captionVideo(req: VideoCaptionRequest): Promise<VideoCaptionResult>;
  audioToParagraph(req: MediaRequest): Promise<string>;
  /** Must return cues with the original start/end timestamps preserved. */
  translateCues(req: TranslateRequest): Promise<Record<string, Cue[]>>;
}

export class ServiceNotConnectedError extends Error {
  constructor(feature: string) {
    super(`${feature} isn't connected yet. AI processing will be available once a provider is set up.`);
    this.name = "ServiceNotConnectedError";
  }
}

const notConnected = (feature: string) => () =>
  Promise.reject(new ServiceNotConnectedError(feature));

export const captionService: CaptionService = {
  connected: false,
  generateCaptions: async (req) => {
    if (req.source.kind === "audio" && req.output === "captions") {
      const result = await requestTranscription({ file: req.source.file, language: req.language, signal: req.signal });
      return segmentsToCues(result.segments);
    }
    if (req.source.kind === "video" && req.output === "captions") {
      const result = await captionVideoFile({ file: req.source.file, language: req.language, signal: req.signal });
      return segmentsToCues(result.segments);
    }
    throw new ServiceNotConnectedError("Caption generation");
  },
  generateTextCaptions: notConnected("Text-to-caption generation"),
  transcribeAudio: (req) => requestTranscription(req),
  captionVideo: (req) => captionVideoFile(req),
  audioToParagraph: notConnected("Audio-to-paragraph conversion"),
  translateCues: notConnected("Subtitle translation"),
};
