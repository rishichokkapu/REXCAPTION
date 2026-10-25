/**
 * Contract for the AI caption backend. The UI only talks to this interface,
 * so a real provider (server functions + AI gateway) can be dropped in later
 * without touching pages.
 *
 * Currently NO provider is connected: every method rejects with
 * ServiceNotConnectedError and pages show sample previews instead.
 */
import type { CaptionSettings, OutputKind } from "../caption-settings";
import type { Cue } from "../subtitles";

export interface TextCaptionRequest {
  text: string;
  language: string;
  tone: string;
  count: number;
}

export interface MediaRequest {
  file: File;
  language: string; // "auto" for detection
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
  readonly connected: boolean;
  /** Caption Studio entry point: returns timed cues for any input kind. */
  generateCaptions(req: GenerateCaptionsRequest): Promise<Cue[]>;
  generateTextCaptions(req: TextCaptionRequest): Promise<string[]>;
  transcribeAudio(req: MediaRequest): Promise<Cue[]>;
  captionVideo(req: MediaRequest): Promise<Cue[]>;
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
  generateCaptions: notConnected("Caption generation"),
  generateTextCaptions: notConnected("Text-to-caption generation"),
  transcribeAudio: notConnected("Audio transcription"),
  captionVideo: notConnected("Video captioning"),
  audioToParagraph: notConnected("Audio-to-paragraph conversion"),
  translateCues: notConnected("Subtitle translation"),
};
