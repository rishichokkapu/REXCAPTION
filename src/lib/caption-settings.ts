/** Caption Studio input/settings model, shared by the UI and the caption service. */

export type InputKind = "text" | "audio" | "video";
export type OutputKind = "captions" | "paragraph";

export interface CaptionSettings {
  maxCharsPerLine: number;
  maxLines: 1 | 2;
  punctuation: boolean;
  removeFillers: boolean;
  timestampPrecision: "sentence" | "word";
  showTimestamps: boolean;
  speakerLabels: boolean;
  speakerCount: "auto" | "2" | "3" | "4";
}

export const DEFAULT_CAPTION_SETTINGS: CaptionSettings = {
  maxCharsPerLine: 42,
  maxLines: 2,
  punctuation: true,
  removeFillers: false,
  timestampPrecision: "sentence",
  showTimestamps: true,
  speakerLabels: false,
  speakerCount: "auto",
};

export const LINE_LENGTH_RANGE = { min: 20, max: 60 } as const;
export const MAX_TEXT_LENGTH = 5000;

interface UploadRule {
  accept: string;
  extensions: string[];
  maxBytes: number;
  hint: string;
}

export const UPLOAD_RULES: Record<"audio" | "video", UploadRule> = {
  audio: {
    accept: "audio/*,.mp3,.wav,.m4a,.aac,.ogg,.flac",
    extensions: ["mp3", "wav", "m4a", "aac", "ogg", "flac"],
    maxBytes: 500 * 1024 * 1024,
    hint: "MP3, WAV, M4A, AAC, OGG or FLAC · up to 500 MB",
  },
  video: {
    accept: "video/*,.mp4,.mov,.mkv,.webm",
    extensions: ["mp4", "mov", "mkv", "webm"],
    maxBytes: 2 * 1024 * 1024 * 1024,
    hint: "MP4, MOV, MKV or WEBM · up to 2 GB",
  },
};

/** Returns a friendly error message, or null when the file is acceptable. */
export function validateUpload(kind: "audio" | "video", file: Pick<File, "name" | "type" | "size">): string | null {
  const rule = UPLOAD_RULES[kind];
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  const typeOk = file.type.startsWith(`${kind}/`) || rule.extensions.includes(ext);
  if (!typeOk) return `This doesn't look like ${kind === "audio" ? "an audio" : "a video"} file. Supported: ${rule.hint.split(" · ")[0]}.`;
  if (file.size > rule.maxBytes) return `This file is too large. ${rule.hint.split(" · ")[1]?.replace("up to", "Maximum is")}.`;
  if (file.size === 0) return "This file is empty.";
  return null;
}

export function formatBytes(bytes: number): string {
  if (bytes >= 1024 ** 3) return `${(bytes / 1024 ** 3).toFixed(2)} GB`;
  if (bytes >= 1024 ** 2) return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}
