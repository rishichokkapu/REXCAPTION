// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { GROQ_TRANSCRIBE_URL, handleTranscribeRequest } from "./transcribe-audio.server";
import {
  checkTranscriptionLanguage,
  normalizeGroqTranscription,
  segmentsToCues,
  toWhisperLanguage,
  TRANSCRIBE_MAX_BYTES,
  validateTranscriptionFile,
} from "./transcription";

function upload(file: File | null, language?: string, opts: { token?: string | null; source?: string } = {}) {
  const form = new FormData();
  if (file) form.append("file", file);
  if (language) form.append("language", language);
  if (opts.source) form.append("source", opts.source);
  const token = opts.token === undefined ? "good-token" : opts.token;
  const headers: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};
  return new Request("http://localhost/api/transcribe-audio", { method: "POST", body: form, headers });
}

/** Fake account store: "good-token" = verified user, "unverified-token" = unverified, anything else = invalid. */
function fakeUsage({ allowed = true }: { allowed?: boolean } = {}) {
  return {
    identify: vi.fn(async (token: string) =>
      token === "good-token"
        ? { userId: "u1", verified: true }
        : token === "unverified-token"
          ? { userId: "u2", verified: false }
          : null,
    ),
    begin: vi.fn(async () => (allowed ? { allowed: true as const, id: "r1" } : { allowed: false as const, used: 15, limit: 15 })),
    finish: vi.fn(async () => {}),
  };
}

const audio = (name = "clip.mp3", bytes = 10, type = "audio/mpeg") => new File([new Uint8Array(bytes)], name, { type });

const groqOk = {
  text: " Hello there. ",
  language: "english",
  duration: 3.2,
  segments: [
    { id: 0, start: 0, end: 1.5, text: " Hello" },
    { id: 1, start: 1.5, end: 3.2, text: " there." },
  ],
};

describe("upload validation", () => {
  it("accepts files up to 25 MB and rejects larger ones", () => {
    expect(validateTranscriptionFile({ name: "a.mp3", type: "audio/mpeg", size: TRANSCRIBE_MAX_BYTES })).toBeNull();
    expect(validateTranscriptionFile({ name: "a.mp3", type: "audio/mpeg", size: TRANSCRIBE_MAX_BYTES + 1 })?.code).toBe("file-too-large");
  });
  it("rejects non-audio files and empty files", () => {
    expect(validateTranscriptionFile({ name: "notes.pdf", type: "application/pdf", size: 10 })?.code).toBe("unsupported-type");
    expect(validateTranscriptionFile({ name: "a.wav", type: "audio/wav", size: 0 })?.code).toBe("empty-file");
  });
  it("blocks languages Whisper can't transcribe but allows auto detect", () => {
    expect(toWhisperLanguage("auto")).toBeNull();
    expect(toWhisperLanguage("te")).toBe("te");
    expect(toWhisperLanguage("fil")).toBe("tl");
    expect(checkTranscriptionLanguage("or")).toMatch(/Odia/);
  });
});

describe("normalization", () => {
  it("returns text, detected language and segments, converted to millisecond cues", () => {
    const r = normalizeGroqTranscription(groqOk);
    expect(r.text).toBe("Hello there.");
    expect(r.language).toEqual({ code: "en", name: "English" });
    expect(r.segments).toEqual([
      { id: 1, start: 0, end: 1.5, text: "Hello" },
      { id: 2, start: 1.5, end: 3.2, text: "there." },
    ]);
    expect(segmentsToCues(r.segments)[1]).toEqual({ id: 2, start: 1500, end: 3200, text: "there." });
  });
});

describe("POST /api/transcribe-audio handler", () => {
  it("sends whisper-large-v3-turbo with verbose_json segment timestamps and the key server-side", async () => {
    const fetchImpl = vi.fn(async () => Response.json(groqOk));
    const res = await handleTranscribeRequest(upload(audio(), "hi"), { apiKey: "test-key", fetchImpl, usage: fakeUsage() });
    expect(res.status).toBe(200);
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(GROQ_TRANSCRIBE_URL);
    expect((init.headers as Record<string, string>)["Authorization"]).toBe("Bearer test-key");
    const body = init.body as FormData;
    expect(body.get("model")).toBe("whisper-large-v3-turbo");
    expect(body.get("response_format")).toBe("verbose_json");
    expect(body.get("timestamp_granularities[]")).toBe("segment");
    expect(body.get("language")).toBe("hi");
    const json = await res.json();
    expect(json.language.code).toBe("en");
    expect(JSON.stringify(json)).not.toContain("test-key");
  });

  it("rejects a request without a file", async () => {
    const res = await handleTranscribeRequest(upload(null), { apiKey: "k", fetchImpl: vi.fn(), usage: fakeUsage() });
    expect(res.status).toBe(400);
    expect((await res.json()).error.code).toBe("missing-file");
  });

  it("rejects unsupported file types before calling Groq", async () => {
    const fetchImpl = vi.fn();
    const res = await handleTranscribeRequest(upload(audio("doc.pdf", 10, "application/pdf")), { apiKey: "k", fetchImpl, usage: fakeUsage() });
    expect(res.status).toBe(415);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("reports a missing key without calling Groq", async () => {
    const fetchImpl = vi.fn();
    const res = await handleTranscribeRequest(upload(audio()), { apiKey: undefined, fetchImpl, usage: fakeUsage() });
    expect(res.status).toBe(503);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("turns a Groq rate limit into a friendly 429", async () => {
    const res = await handleTranscribeRequest(upload(audio()), {
      apiKey: "k",
      fetchImpl: vi.fn(async () => new Response("slow down", { status: 429 })),
      usage: fakeUsage(),
    });
    expect(res.status).toBe(429);
    expect((await res.json()).error.code).toBe("rate-limited");
  });

  it("refuses cross-site browser requests", async () => {
    const req = upload(audio());
    const crossSite = new Request(req, { headers: new Headers({ ...Object.fromEntries(req.headers), "sec-fetch-site": "cross-site" }) });
    const res = await handleTranscribeRequest(crossSite, { apiKey: "k", fetchImpl: vi.fn(), usage: fakeUsage() });
    expect(res.status).toBe(403);
  });
});

describe("sign-in and free video protection", () => {
  it("turns away visitors who aren't signed in before calling Groq", async () => {
    const fetchImpl = vi.fn();
    const res = await handleTranscribeRequest(upload(audio(), undefined, { token: null }), { apiKey: "k", fetchImpl, usage: fakeUsage() });
    expect(res.status).toBe(401);
    expect((await res.json()).error.code).toBe("unauthenticated");
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("turns away an invalid or expired sign-in", async () => {
    const fetchImpl = vi.fn();
    const res = await handleTranscribeRequest(upload(audio(), undefined, { token: "forged" }), { apiKey: "k", fetchImpl, usage: fakeUsage() });
    expect(res.status).toBe(401);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("turns away accounts whose email isn't verified", async () => {
    const fetchImpl = vi.fn();
    const res = await handleTranscribeRequest(upload(audio(), undefined, { token: "unverified-token" }), { apiKey: "k", fetchImpl, usage: fakeUsage() });
    expect(res.status).toBe(403);
    expect((await res.json()).error.code).toBe("email-not-verified");
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("refuses a video once the 15 free videos are used, without calling Groq", async () => {
    const fetchImpl = vi.fn();
    const usage = fakeUsage({ allowed: false });
    const wav = new File([new Uint8Array(10)], "clip.mp4", { type: "video/mp4" });
    const res = await handleTranscribeRequest(upload(wav, undefined, { source: "video" }), { apiKey: "k", fetchImpl, usage });
    expect(res.status).toBe(403);
    const body = await res.json();
    expect(body.error.code).toBe("quota-exceeded");
    expect(body.error.message).toMatch(/15 free videos/);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("records a successful video run as success (it uses a free video)", async () => {
    const usage = fakeUsage();
    const clip = new File([new Uint8Array(10)], "clip.mp4", { type: "video/mp4" });
    const res = await handleTranscribeRequest(upload(clip, undefined, { source: "video" }), {
      apiKey: "k",
      fetchImpl: vi.fn(async () => Response.json(groqOk)),
      usage,
    });
    expect(res.status).toBe(200);
    expect(usage.begin).toHaveBeenCalledWith(expect.objectContaining({ userId: "u1", source: "video" }));
    expect(usage.finish).toHaveBeenCalledWith("r1", expect.objectContaining({ status: "success" }));
  });

  it("records a failed run as failed, so it doesn't use a free video", async () => {
    const usage = fakeUsage();
    const clip = new File([new Uint8Array(10)], "clip.mp4", { type: "video/mp4" });
    const res = await handleTranscribeRequest(upload(clip, undefined, { source: "video" }), {
      apiKey: "k",
      fetchImpl: vi.fn(async () => new Response("bad", { status: 500 })),
      usage,
    });
    expect(res.status).toBe(502);
    expect(usage.finish).toHaveBeenCalledWith("r1", expect.objectContaining({ status: "failed", errorCode: "upstream-error" }));
  });

  it("logs audio runs as audio, which never count toward the video limit", async () => {
    const usage = fakeUsage();
    await handleTranscribeRequest(upload(audio()), { apiKey: "k", fetchImpl: vi.fn(async () => Response.json(groqOk)), usage });
    expect(usage.begin).toHaveBeenCalledWith(expect.objectContaining({ source: "audio" }));
  });
});
