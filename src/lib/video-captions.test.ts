// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { handleTranscribeRequest } from "./transcribe-audio.server";
import {
  EXTRACT_SAMPLE_RATE,
  VIDEO_MAX_BYTES,
  VIDEO_MAX_SECONDS,
  encodeWav,
  inspectWav,
  mixToMono,
  validateVideoDuration,
  validateVideoFile,
} from "./video-captions";

const groqOk = {
  text: "Hello there.",
  language: "english",
  duration: 2,
  segments: [{ id: 0, start: 0.5, end: 2, text: " Hello there." }],
};

function videoUpload(file: File, language = "auto") {
  const form = new FormData();
  form.append("file", file);
  form.append("language", language);
  form.append("source", "video");
  return new Request("http://localhost/api/transcribe-audio", {
    method: "POST",
    body: form,
    headers: { Authorization: "Bearer good-token" },
  });
}

const usage = () => ({
  identify: vi.fn(async () => ({ userId: "u1", verified: true })),
  begin: vi.fn(async () => ({ allowed: true as const, id: "r1" })),
  finish: vi.fn(async () => {}),
});

const wavFile = (seconds: number, rate = EXTRACT_SAMPLE_RATE) =>
  new File([encodeWav(new Float32Array(Math.round(seconds * rate)).fill(0.2), rate)], "clip-audio.wav", { type: "audio/wav" });

describe("video file rules", () => {
  it("accepts MP4, MOV and WEBM videos", () => {
    expect(validateVideoFile({ name: "a.mp4", type: "video/mp4", size: 10 })).toBeNull();
    expect(validateVideoFile({ name: "a.MOV", type: "video/quicktime", size: 10 })).toBeNull();
    expect(validateVideoFile({ name: "a.webm", type: "video/webm", size: 10 })).toBeNull();
  });
  it("rejects other formats, empty files and videos over 500 MB", () => {
    expect(validateVideoFile({ name: "a.avi", type: "video/x-msvideo", size: 10 })?.code).toBe("unsupported-video");
    expect(validateVideoFile({ name: "a.mp4", type: "video/mp4", size: 0 })?.code).toBe("empty-file");
    expect(validateVideoFile({ name: "a.mp4", type: "video/mp4", size: VIDEO_MAX_BYTES })).toBeNull();
    expect(validateVideoFile({ name: "a.mp4", type: "video/mp4", size: VIDEO_MAX_BYTES + 1 })?.code).toBe("video-too-large");
  });
  it("allows videos up to 12 minutes", () => {
    expect(VIDEO_MAX_SECONDS).toBe(720);
    expect(validateVideoDuration(720)).toBeNull();
    expect(validateVideoDuration(721)?.code).toBe("video-too-long");
    expect(validateVideoDuration(null)).toBeNull();
  });
  it("12 minutes of extracted audio fits the 25 MB transcription limit", () => {
    expect(44 + VIDEO_MAX_SECONDS * EXTRACT_SAMPLE_RATE * 2).toBeLessThan(25 * 1024 * 1024);
  });
});

describe("audio extraction helpers", () => {
  it("mixes stereo to mono and reports the peak", () => {
    const { samples, peak } = mixToMono([new Float32Array([1, 0.5]), new Float32Array([0, -0.5])]);
    expect(Array.from(samples)).toEqual([0.5, 0]);
    expect(peak).toBe(0.5);
  });
  it("writes a WAV whose header reports the same length and format", () => {
    const wav = encodeWav(new Float32Array(EXTRACT_SAMPLE_RATE * 3), EXTRACT_SAMPLE_RATE);
    const info = inspectWav(wav, wav.byteLength);
    expect(info).toEqual({ sampleRate: 16000, channels: 1, bitsPerSample: 16, duration: 3 });
  });
  it("does not treat a non-WAV file as audio", () => {
    expect(inspectWav(new ArrayBuffer(64), 64)).toBeNull();
  });
});

describe("video uploads to /api/transcribe-audio", () => {
  it("transcribes extracted video audio and keeps segment timestamps", async () => {
    const fetchImpl = vi.fn(async () => Response.json(groqOk));
    const res = await handleTranscribeRequest(videoUpload(wavFile(2)), { apiKey: "k", fetchImpl, usage: usage() });
    expect(res.status).toBe(200);
    expect((await res.json()).segments[0]).toEqual({ id: 1, start: 0.5, end: 2, text: "Hello there." });
  });
  it("passes the chosen spoken language to Whisper", async () => {
    const fetchImpl = vi.fn(async () => Response.json(groqOk));
    await handleTranscribeRequest(videoUpload(wavFile(1), "te"), { apiKey: "k", fetchImpl, usage: usage() });
    const [, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect((init.body as FormData).get("language")).toBe("te");
  });
  it("rejects extracted audio longer than 12 minutes without calling Groq", async () => {
    const fetchImpl = vi.fn();
    const res = await handleTranscribeRequest(videoUpload(wavFile(VIDEO_MAX_SECONDS + 5, 8000)), { apiKey: "k", fetchImpl, usage: usage() });
    expect(res.status).toBe(413);
    expect((await res.json()).error.code).toBe("video-too-long");
    expect(fetchImpl).not.toHaveBeenCalled();
  });
  it("rejects a fake WAV without calling Groq", async () => {
    const fetchImpl = vi.fn();
    const fake = new File([new Uint8Array(100)], "x.wav", { type: "audio/wav" });
    const res = await handleTranscribeRequest(videoUpload(fake), { apiKey: "k", fetchImpl, usage: usage() });
    expect(res.status).toBe(422);
    expect(fetchImpl).not.toHaveBeenCalled();
  });
  it("accepts an original MP4 when the browser couldn't extract the sound", async () => {
    const fetchImpl = vi.fn(async () => Response.json(groqOk));
    const mp4 = new File([new Uint8Array(100)], "clip.mp4", { type: "video/mp4" });
    const res = await handleTranscribeRequest(videoUpload(mp4), { apiKey: "k", fetchImpl, usage: usage() });
    expect(res.status).toBe(200);
  });
});
