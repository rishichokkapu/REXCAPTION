/**
 * Audio transcription contract shared by the browser and the server endpoint
 * (`/api/transcribe-audio`). Pure helpers only — no secrets, no network.
 */
import { z } from "zod";
import { LANGUAGES } from "./languages";
import type { Cue } from "./subtitles";

export const TRANSCRIPTION_MODEL = "whisper-large-v3-turbo";
export const TRANSCRIBE_ENDPOINT = "/api/transcribe-audio";

/** Groq's per-file upload limit for direct uploads. */
export const TRANSCRIBE_MAX_BYTES = 25 * 1024 * 1024;

/** File types Groq's transcription endpoint accepts. */
export const TRANSCRIBE_EXTENSIONS = ["mp3", "wav", "m4a", "ogg", "opus", "flac", "webm", "mp4", "mpeg", "mpga"] as const;
export const TRANSCRIBE_ACCEPT = `audio/*,${TRANSCRIBE_EXTENSIONS.map((e) => `.${e}`).join(",")}`;
export const TRANSCRIBE_HINT = "MP3, WAV, M4A, OGG, OPUS, FLAC or WEBM · up to 25 MB";

/** ISO-639-1 codes Whisper can be told to expect. */
const WHISPER_CODES = new Set(
  (
    "af am ar as az ba be bg bn bo br bs ca cs cy da de el en es et eu fa fi fo fr gl gu ha haw he hi hr ht hu hy id is it ja jw ka kk km kn ko la lb ln lo lt lv mg mi mk ml mn mr ms mt my ne nl nn no oc pa pl ps pt ro ru sa sd si sk sl sn so sq sr su sv sw ta te tg th tk tl tr tt uk ur uz vi yi yo zh yue"
  ).split(" "),
);
/** Our language codes that Whisper knows under a different code. */
const CODE_ALIASES: Record<string, string> = { fil: "tl" };
/** Whisper's language names that differ from our catalogue names. */
const NAME_ALIASES: Record<string, string> = { tagalog: "fil", panjabi: "pa", castilian: "es", flemish: "nl", moldavian: "ro", sinhalese: "si" };

export type TranscriptionErrorCode =
  | "invalid-request"
  | "missing-file"
  | "empty-file"
  | "unsupported-type"
  | "file-too-large"
  | "unsupported-language"
  | "not-configured"
  | "service-auth"
  | "rate-limited"
  | "unreadable-audio"
  | "no-speech"
  | "upstream-error"
  | "network"
  | "cancelled"
  // Video Captions
  | "unsupported-video"
  | "video-too-large"
  | "video-too-long"
  | "no-audio-track"
  | "silent-audio"
  | "extraction-failed"
  // Accounts and free videos
  | "unauthenticated"
  | "email-not-verified"
  | "quota-exceeded"
  | "usage-unavailable";

/** What the uploaded audio came from. "video" = sound extracted from a user's video (or the video itself). */
export type TranscriptionSource = "audio" | "video";

export interface TranscriptSegment {
  id: number;
  /** Seconds from the start of the audio. */
  start: number;
  end: number;
  text: string;
}

export interface TranscriptionResult {
  text: string;
  /** `code` is null when the detected language isn't in our catalogue. */
  language: { code: string | null; name: string };
  /** Audio length in seconds, when the service reports it. */
  duration: number | null;
  segments: TranscriptSegment[];
  model: string;
}

export interface TranscriptionErrorBody {
  error: { code: TranscriptionErrorCode; message: string };
}

export function languageName(code: string): string {
  return LANGUAGES.find((l) => l.code === code)?.name ?? code;
}

/** Whisper code for one of our language codes; null when "auto"; undefined when unsupported. */
export function toWhisperLanguage(code: string): string | null | undefined {
  if (code === "auto") return null;
  const mapped = CODE_ALIASES[code] ?? code;
  return WHISPER_CODES.has(mapped) ? mapped : undefined;
}

/** Friendly message when a chosen language can't be transcribed, otherwise null. */
export function checkTranscriptionLanguage(code: string): string | null {
  if (toWhisperLanguage(code) !== undefined) return null;
  return `${languageName(code)} isn't supported by the transcription service yet. Choose "Auto detect" or another language.`;
}

/** Validates a file before upload. Returns null when it's acceptable. */
export function validateTranscriptionFile(
  file: Pick<File, "name" | "type" | "size">,
): { code: TranscriptionErrorCode; message: string } | null {
  const ext = file.name.includes(".") ? (file.name.split(".").pop()?.toLowerCase() ?? "") : "";
  const extOk = (TRANSCRIBE_EXTENSIONS as readonly string[]).includes(ext);
  const typeOk = file.type.startsWith("audio/") && (ext === "" || extOk);
  if (!extOk && !typeOk) {
    return { code: "unsupported-type", message: `This file type can't be transcribed. Use ${TRANSCRIBE_HINT.split(" · ")[0]}.` };
  }
  if (file.size === 0) return { code: "empty-file", message: "This file is empty. Please choose another audio file." };
  if (file.size > TRANSCRIBE_MAX_BYTES) {
    return { code: "file-too-large", message: "This file is larger than 25 MB. Please upload a shorter or more compressed recording." };
  }
  return null;
}

/** Maps a language name or code reported by the service to our catalogue. */
export function resolveDetectedLanguage(raw: string | undefined | null): { code: string | null; name: string } {
  const value = (raw ?? "").trim();
  if (!value) return { code: null, name: "Unknown" };
  const lower = value.toLowerCase();
  const aliased = NAME_ALIASES[lower];
  const match =
    LANGUAGES.find((l) => l.code === (aliased ?? lower)) ??
    LANGUAGES.find((l) => l.name.toLowerCase() === lower) ??
    LANGUAGES.find((l) => l.code === Object.entries(CODE_ALIASES).find(([, w]) => w === lower)?.[0]);
  if (match) return { code: match.code, name: match.name };
  return { code: null, name: value.charAt(0).toUpperCase() + value.slice(1) };
}

const groqVerboseSchema = z.object({
  text: z.string().default(""),
  language: z.string().nullish(),
  duration: z.number().nullish(),
  segments: z
    .array(
      z.object({
        id: z.number().optional(),
        start: z.number(),
        end: z.number(),
        text: z.string(),
      }),
    )
    .nullish(),
});

/** Converts Groq's verbose_json response into REXCAPTION's stable format. Throws on malformed input. */
export function normalizeGroqTranscription(raw: unknown): TranscriptionResult {
  const parsed = groqVerboseSchema.parse(raw);
  const segments = (parsed.segments ?? [])
    .map((s, i) => ({
      id: i + 1,
      start: Math.max(0, s.start),
      end: Math.max(s.start, s.end),
      text: s.text.trim(),
    }))
    .filter((s) => s.text.length > 0);
  return {
    text: parsed.text.trim(),
    language: resolveDetectedLanguage(parsed.language),
    duration: parsed.duration ?? null,
    segments,
    model: TRANSCRIPTION_MODEL,
  };
}

/** Turns transcript segments into editable subtitle cues (milliseconds). */
export function segmentsToCues(segments: TranscriptSegment[]): Cue[] {
  return segments.map((s, i) => ({
    id: i + 1,
    start: Math.round(s.start * 1000),
    end: Math.round(s.end * 1000),
    text: s.text,
  }));
}
