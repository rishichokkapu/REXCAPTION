/**
 * Browser-only: pulls the sound track out of a video file as 16 kHz mono WAV.
 * Uses the browser's own media decoders (Web Audio), so nothing leaves the device
 * until the extracted audio is sent for transcription. Only call from event handlers.
 */
import {
  EXTRACT_SAMPLE_RATE,
  SILENCE_PEAK,
  encodeWav,
  mixToMono,
} from "../video-captions";

export class VideoAudioError extends Error {
  constructor(
    public readonly code: "no-audio-track" | "silent-audio" | "extraction-failed" | "cancelled",
    message: string,
  ) {
    super(message);
    this.name = "VideoAudioError";
  }
}

/** Reads the video length from its metadata. Resolves null when the browser can't read it. */
export function readVideoDuration(file: File, timeoutMs = 15_000): Promise<number | null> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement("video");
    let settled = false;
    const done = (value: number | null) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      video.removeAttribute("src");
      video.load();
      URL.revokeObjectURL(url);
      resolve(value);
    };
    const timer = setTimeout(() => done(null), timeoutMs);
    video.preload = "metadata";
    video.muted = true;
    video.onloadedmetadata = () => done(Number.isFinite(video.duration) ? video.duration : null);
    video.onerror = () => done(null);
    video.src = url;
  });
}

export interface ExtractedAudio {
  /** WAV file ready to upload. */
  file: File;
  /** Seconds of audio extracted. */
  duration: number;
}

function throwIfAborted(signal?: AbortSignal) {
  if (signal?.aborted) throw new VideoAudioError("cancelled", "Video captioning was cancelled.");
}

export async function extractVideoAudio(video: File, signal?: AbortSignal): Promise<ExtractedAudio> {
  throwIfAborted(signal);
  const OfflineCtx: typeof OfflineAudioContext | undefined =
    globalThis.OfflineAudioContext ?? (globalThis as unknown as { webkitOfflineAudioContext?: typeof OfflineAudioContext }).webkitOfflineAudioContext;
  if (!OfflineCtx) {
    throw new VideoAudioError("extraction-failed", "This browser can't read the sound from videos. Please try the latest Chrome, Edge, Safari or Firefox.");
  }

  let bytes: ArrayBuffer;
  try {
    bytes = await video.arrayBuffer();
  } catch {
    throw new VideoAudioError("extraction-failed", "We couldn't open this video file. Please choose it again.");
  }
  throwIfAborted(signal);

  // Decoding into a 16 kHz context resamples the sound track as it decodes.
  const ctx = new OfflineCtx(1, 1, EXTRACT_SAMPLE_RATE);
  let decoded: AudioBuffer;
  try {
    decoded = await ctx.decodeAudioData(bytes);
  } catch {
    throw new VideoAudioError(
      "no-audio-track",
      "We couldn't find a sound track we can read in this video. It may have no audio, or use a sound format this browser can't open. Try exporting it as MP4 (H.264 with AAC audio).",
    );
  }
  throwIfAborted(signal);

  if (decoded.length === 0 || decoded.duration < 0.2) {
    throw new VideoAudioError("no-audio-track", "This video doesn't have any sound to caption.");
  }
  const channels = Array.from({ length: decoded.numberOfChannels }, (_, i) => decoded.getChannelData(i));
  const { samples, peak } = mixToMono(channels);
  if (peak < SILENCE_PEAK) {
    throw new VideoAudioError("silent-audio", "This video's sound track is silent, so there is nothing to caption.");
  }
  const wav = encodeWav(samples, decoded.sampleRate);
  const base = video.name.replace(/\.[^.]+$/, "") || "video";
  return {
    file: new File([wav], `${base}-audio.wav`, { type: "audio/wav" }),
    duration: decoded.duration,
  };
}
