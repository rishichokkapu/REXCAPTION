/**
 * Server-only handler for POST /api/transcribe-audio.
 * Receives a multipart audio upload, forwards it to Groq Whisper and returns
 * REXCAPTION's normalized transcript JSON. The Groq key never leaves the server.
 */
import {
  checkTranscriptionLanguage,
  normalizeGroqTranscription,
  toWhisperLanguage,
  TRANSCRIBE_MAX_BYTES,
  TRANSCRIPTION_MODEL,
  validateTranscriptionFile,
  type TranscriptionErrorBody,
  type TranscriptionErrorCode,
  type TranscriptionResult,
  type TranscriptionSource,
} from "./transcription";
import { fileExtension, inspectWav, VIDEO_MAX_SECONDS } from "./video-captions";

export const GROQ_TRANSCRIBE_URL = "https://api.groq.com/openai/v1/audio/transcriptions";

const JSON_HEADERS = { "cache-control": "no-store" } as const;

function fail(status: number, code: TranscriptionErrorCode, message: string): Response {
  const body: TranscriptionErrorBody = { error: { code, message } };
  return Response.json(body, { status, headers: JSON_HEADERS });
}

/**
 * Video Captions uploads are either the 16 kHz WAV extracted in the browser, or the
 * original MP4/WEBM when the browser couldn't extract it (Groq reads those directly).
 * Verifies the WAV header and enforces the video length limit before spending Groq usage.
 */
async function checkVideoAudio(file: File): Promise<Response | null> {
  const ext = fileExtension(file.name);
  if (ext === "mp4" || ext === "webm") return null;
  if (ext !== "wav") {
    return fail(415, "unsupported-video", "Video captions accept the sound from MP4, MOV or WEBM videos only.");
  }
  const info = inspectWav(await file.slice(0, 4096).arrayBuffer(), file.size);
  if (!info) {
    return fail(422, "unreadable-audio", "The sound extracted from this video couldn't be read. Please try again or use another video.");
  }
  if (info.duration > VIDEO_MAX_SECONDS + 1) {
    return fail(413, "video-too-long", "This video is longer than 12 minutes. Please trim it and try again.");
  }
  return null;
}

/** Who is calling, and the per-account usage record. Backed by Lovable Cloud in production. */
export interface UsageGate {
  /** Resolves a sign-in token to its account, or null when the token is invalid/expired. */
  identify(token: string): Promise<{ userId: string; verified: boolean } | null>;
  /** Reserves a usage record; refuses video runs once the free videos are used up. */
  begin(input: {
    userId: string;
    source: TranscriptionSource;
    fileName: string;
    fileBytes: number;
    language: string;
  }): Promise<{ allowed: true; id: string } | { allowed: false; used: number; limit: number }>;
  /** Marks the reserved record. Only "success" uses up a free video. */
  finish(
    id: string,
    outcome: { status: "success" | "failed"; errorCode: string | null; audioSeconds: number | null; language: string | null },
  ): Promise<void>;
}

interface Deps {
  apiKey: string | undefined;
  fetchImpl?: typeof fetch;
  usage: UsageGate | null;
}

function bearerToken(request: Request): string | null {
  const header = request.headers.get("authorization") ?? "";
  const match = /^Bearer\s+(.+)$/i.exec(header.trim());
  return match?.[1]?.trim() || null;
}

export async function handleTranscribeRequest(request: Request, { apiKey, fetchImpl = fetch, usage }: Deps): Promise<Response> {
  // Block other websites from using this endpoint through a visitor's browser.
  if (request.headers.get("sec-fetch-site") === "cross-site") {
    return fail(403, "invalid-request", "This endpoint can only be used from the REXCAPTION website.");
  }
  if (!apiKey) {
    return fail(503, "not-configured", "Transcription isn't set up on the server yet. Please try again later.");
  }
  if (!usage) {
    return fail(503, "usage-unavailable", "Accounts aren't available right now, so transcription is paused. Please try again later.");
  }

  // Sign-in is checked before the upload is even read.
  const token = bearerToken(request);
  if (!token) return fail(401, "unauthenticated", "Please sign in to use transcription.");
  let caller: { userId: string; verified: boolean } | null;
  try {
    caller = await usage.identify(token);
  } catch (err) {
    console.error("[transcribe-audio] account check failed", err instanceof Error ? err.message : err);
    return fail(503, "usage-unavailable", "We couldn't check your account right now. Please try again in a moment.");
  }
  if (!caller) return fail(401, "unauthenticated", "Your sign-in has expired. Please sign in again.");
  if (!caller.verified) {
    return fail(403, "email-not-verified", "Please verify your email address before using transcription.");
  }

  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().startsWith("multipart/form-data")) {
    return fail(415, "invalid-request", "Please send the audio as a file upload.");
  }
  const declared = Number(request.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > TRANSCRIBE_MAX_BYTES + 1024 * 1024) {
    return fail(413, "file-too-large", "This file is larger than 25 MB. Please upload a shorter or more compressed recording.");
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return fail(400, "invalid-request", "We couldn't read the upload. Please choose the file again.");
  }

  const file = form.get("file");
  if (!file || typeof file === "string") {
    return fail(400, "missing-file", "No audio file was attached. Please choose a file to transcribe.");
  }
  const problem = validateTranscriptionFile(file);
  if (problem) {
    const status = problem.code === "file-too-large" ? 413 : problem.code === "unsupported-type" ? 415 : 400;
    return fail(status, problem.code, problem.message);
  }

  const languageField = form.get("language");
  const language = typeof languageField === "string" && languageField.trim() ? languageField.trim().toLowerCase() : "auto";
  if (!/^(auto|[a-z]{2,3})$/.test(language)) {
    return fail(400, "unsupported-language", "That language code isn't valid. Choose a language from the list.");
  }
  const languageProblem = checkTranscriptionLanguage(language);
  if (languageProblem) return fail(400, "unsupported-language", languageProblem);
  const whisperLanguage = toWhisperLanguage(language);

  const source: TranscriptionSource = form.get("source") === "video" ? "video" : "audio";
  if (source === "video") {
    const videoProblem = await checkVideoAudio(file);
    if (videoProblem) return videoProblem;
  }

  let reservation: Awaited<ReturnType<UsageGate["begin"]>>;
  try {
    reservation = await usage.begin({ userId: caller.userId, source, fileName: file.name || "upload", fileBytes: file.size, language });
  } catch (err) {
    console.error("[transcribe-audio] usage reservation failed", err instanceof Error ? err.message : err);
    return fail(503, "usage-unavailable", "We couldn't check your free videos right now. Please try again in a moment.");
  }
  if (!reservation.allowed) {
    return fail(
      403,
      "quota-exceeded",
      `You've used all ${reservation.limit} free videos on this account. Audio Transcription is still available.`,
    );
  }

  const outcome = await callGroq(file, whisperLanguage ?? null, apiKey, fetchImpl, request.signal);
  try {
    await usage.finish(reservation.id, {
      status: outcome.result ? "success" : "failed",
      errorCode: outcome.errorCode,
      audioSeconds: outcome.result?.duration ?? null,
      language: outcome.result?.language.code ?? null,
    });
  } catch (err) {
    console.error("[transcribe-audio] usage update failed", err instanceof Error ? err.message : err);
  }
  return outcome.response;
}

async function callGroq(
  file: File,
  whisperLanguage: string | null,
  apiKey: string,
  fetchImpl: typeof fetch,
  signal: AbortSignal,
): Promise<{ response: Response; result: TranscriptionResult | null; errorCode: string | null }> {
  const failed = (status: number, code: TranscriptionErrorCode, message: string) => ({
    response: fail(status, code, message),
    result: null,
    errorCode: code,
  });

  const upstreamForm = new FormData();
  upstreamForm.append("file", file, file.name || "audio");
  upstreamForm.append("model", TRANSCRIPTION_MODEL);
  upstreamForm.append("response_format", "verbose_json");
  upstreamForm.append("timestamp_granularities[]", "segment");
  upstreamForm.append("temperature", "0");
  if (whisperLanguage) upstreamForm.append("language", whisperLanguage);

  let upstream: Response;
  try {
    upstream = await fetchImpl(GROQ_TRANSCRIBE_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}` },
      body: upstreamForm,
      signal,
    });
  } catch (err) {
    if (signal.aborted) return failed(499, "cancelled", "Transcription was cancelled.");
    console.error("[transcribe-audio] network error", err instanceof Error ? err.message : err);
    return failed(502, "network", "We couldn't reach the transcription service. Please try again in a moment.");
  }

  if (!upstream.ok) {
    const detail = (await upstream.text().catch(() => "")).slice(0, 500);
    console.error(`[transcribe-audio] Groq responded ${upstream.status}: ${detail}`);
    switch (upstream.status) {
      case 400:
      case 422:
        return failed(422, "unreadable-audio", "The transcription service couldn't process this audio. Make sure the file plays correctly and contains speech.");
      case 401:
      case 403:
        return failed(502, "service-auth", "The transcription service rejected the server's credentials. The site owner needs to check the Groq API key.");
      case 413:
        return failed(413, "file-too-large", "This file is too large for the transcription service. Please upload a file under 25 MB.");
      case 429:
        return failed(429, "rate-limited", "The transcription service is busy right now. Please wait a minute and try again.");
      default:
        return failed(502, "upstream-error", "The transcription service is having trouble right now. Please try again shortly.");
    }
  }

  let result: TranscriptionResult;
  try {
    result = normalizeGroqTranscription(await upstream.json());
  } catch (err) {
    console.error("[transcribe-audio] unexpected response shape", err instanceof Error ? err.message : err);
    return failed(502, "upstream-error", "The transcription service returned an unexpected response. Please try again.");
  }
  if (!result.text && result.segments.length === 0) {
    return failed(422, "no-speech", "No speech was detected in this audio. Try a recording with clearer speech.");
  }
  return { response: Response.json(result, { headers: JSON_HEADERS }), result, errorCode: null };
}
