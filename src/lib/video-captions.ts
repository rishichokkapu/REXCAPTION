/**
 * Video Captions rules shared by the browser and the transcription endpoint.
 * Pure helpers only (no DOM, no network) so they can be tested and reused on the server.
 *
 * Flow: the browser pulls the sound out of the video as 16 kHz mono WAV, then sends
 * that audio to the existing /api/transcribe-audio endpoint (source = "video").
 */

export const VIDEO_EXTENSIONS = ["mp4", "mov", "webm", "m4v"] as const;
export const VIDEO_ACCEPT = "video/mp4,video/quicktime,video/webm,.mp4,.mov,.webm,.m4v";
/** Largest video we will open in the browser. */
export const VIDEO_MAX_BYTES = 500 * 1024 * 1024;
/** Longest video we caption; 12 minutes of 16 kHz mono WAV is ~23 MB, under the 25 MB transcription limit. */
export const VIDEO_MAX_SECONDS = 12 * 60;
export const VIDEO_HINT = "MP4, MOV or WEBM · up to 500 MB · up to 12 minutes";

/** Audio format we extract: what Whisper uses internally, so no quality is lost. */
export const EXTRACT_SAMPLE_RATE = 16_000;
/** Peak level below which the sound track is treated as silent. */
export const SILENCE_PEAK = 0.001;

export type VideoProblemCode = "unsupported-video" | "empty-file" | "video-too-large" | "video-too-long";

export interface VideoProblem {
  code: VideoProblemCode;
  message: string;
}

export function fileExtension(name: string): string {
  return name.includes(".") ? (name.split(".").pop()?.toLowerCase() ?? "") : "";
}

/** Validates a chosen video before anything is read or uploaded. Returns null when acceptable. */
export function validateVideoFile(file: Pick<File, "name" | "type" | "size">): VideoProblem | null {
  const ext = fileExtension(file.name);
  const extOk = (VIDEO_EXTENSIONS as readonly string[]).includes(ext);
  const typeOk = ["video/mp4", "video/quicktime", "video/webm", "video/x-m4v"].includes(file.type);
  if (!extOk && !typeOk) {
    return { code: "unsupported-video", message: "This video format isn't supported. Please upload an MP4, MOV or WEBM file." };
  }
  if (file.size === 0) return { code: "empty-file", message: "This video file is empty. Please choose another video." };
  if (file.size > VIDEO_MAX_BYTES) {
    return { code: "video-too-large", message: "This video is larger than 500 MB. Please upload a shorter or more compressed video." };
  }
  return null;
}

/** Checks the video length (seconds). Returns null when acceptable or unknown. */
export function validateVideoDuration(seconds: number | null | undefined): VideoProblem | null {
  if (seconds == null || !Number.isFinite(seconds)) return null;
  if (seconds > VIDEO_MAX_SECONDS + 0.5) {
    return {
      code: "video-too-long",
      message: `This video is ${formatMinutes(seconds)} long. Videos can be up to ${formatMinutes(VIDEO_MAX_SECONDS)} — please trim it and try again.`,
    };
  }
  return null;
}

function formatMinutes(seconds: number): string {
  const total = Math.round(seconds);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return s ? `${m} min ${s} s` : `${m} min`;
}

/** Averages all channels into one mono track and reports the loudest sample. */
export function mixToMono(channels: Float32Array[]): { samples: Float32Array; peak: number } {
  const length = channels[0]?.length ?? 0;
  const samples = new Float32Array(length);
  let peak = 0;
  const n = channels.length || 1;
  for (let i = 0; i < length; i++) {
    let sum = 0;
    for (const ch of channels) sum += ch[i] ?? 0;
    const v = sum / n;
    samples[i] = v;
    const a = v < 0 ? -v : v;
    if (a > peak) peak = a;
  }
  return { samples, peak };
}

/** Encodes mono float samples as a 16-bit PCM WAV file. */
export function encodeWav(samples: Float32Array, sampleRate: number): ArrayBuffer {
  const dataBytes = samples.length * 2;
  const buffer = new ArrayBuffer(44 + dataBytes);
  const view = new DataView(buffer);
  const write = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i++) view.setUint8(offset + i, text.charCodeAt(i));
  };
  write(0, "RIFF");
  view.setUint32(4, 36 + dataBytes, true);
  write(8, "WAVE");
  write(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true); // byte rate
  view.setUint16(32, 2, true); // block align
  view.setUint16(34, 16, true); // bits per sample
  write(36, "data");
  view.setUint32(40, dataBytes, true);
  let offset = 44;
  for (let i = 0; i < samples.length; i++, offset += 2) {
    const s = Math.max(-1, Math.min(1, samples[i] ?? 0));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  return buffer;
}

export interface WavInfo {
  sampleRate: number;
  channels: number;
  bitsPerSample: number;
  /** Seconds of audio described by the header. */
  duration: number;
}

/** Reads a PCM WAV header (first bytes of the file). Returns null when it isn't a readable WAV. */
export function inspectWav(header: ArrayBuffer, totalBytes: number): WavInfo | null {
  if (header.byteLength < 44) return null;
  const view = new DataView(header);
  const tag = (offset: number) =>
    String.fromCharCode(view.getUint8(offset), view.getUint8(offset + 1), view.getUint8(offset + 2), view.getUint8(offset + 3));
  if (tag(0) !== "RIFF" || tag(8) !== "WAVE") return null;
  let offset = 12;
  let fmt: { channels: number; sampleRate: number; byteRate: number; bits: number } | null = null;
  while (offset + 8 <= header.byteLength) {
    const id = tag(offset);
    const size = view.getUint32(offset + 4, true);
    if (id === "fmt " && offset + 24 <= header.byteLength) {
      fmt = {
        channels: view.getUint16(offset + 10, true),
        sampleRate: view.getUint32(offset + 12, true),
        byteRate: view.getUint32(offset + 16, true),
        bits: view.getUint16(offset + 22, true),
      };
    }
    if (id === "data") {
      if (!fmt || fmt.byteRate === 0) return null;
      const dataBytes = Math.min(size, Math.max(0, totalBytes - (offset + 8)));
      return { sampleRate: fmt.sampleRate, channels: fmt.channels, bitsPerSample: fmt.bits, duration: dataBytes / fmt.byteRate };
    }
    offset += 8 + size + (size % 2);
  }
  return null;
}
