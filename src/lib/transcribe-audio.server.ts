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

interface Deps {
  apiKey: string | undefined;
  fetchImpl?: typeof fetch;
}

export async function handleTranscribeRequest(request: Request, { apiKey, fetchImpl = fetch }: Deps): Promise<Response> {
  // Block other websites from using this endpoint through a visitor's browser.
  if (request.headers.get("sec-fetch-site") === "cross-site") {
    return fail(403, "invalid-request", "This endpoint can only be used from the REXCAPTION website.");
  }
  if (!apiKey) {
    return fail(503, "not-configured", "Transcription isn't set up on the server yet. Please try again later.");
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

  if (form.get("source") === "video") {
    const videoProblem = await checkVideoAudio(file);
    if (videoProblem) return videoProblem;
  }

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
      signal: request.signal,
    });
  } catch (err) {
    if (request.signal.aborted) return fail(499, "cancelled", "Transcription was cancelled.");
    console.error("[transcribe-audio] network error", err instanceof Error ? err.message : err);
    return fail(502, "network", "We couldn't reach the transcription service. Please try again in a moment.");
  }

  if (!upstream.ok) {
    const detail = (await upstream.text().catch(() => "")).slice(0, 500);
    console.error(`[transcribe-audio] Groq responded ${upstream.status}: ${detail}`);
    switch (upstream.status) {
      case 400:
      case 422:
        return fail(422, "unreadable-audio", "The transcription service couldn't process this audio. Make sure the file plays correctly and contains speech.");
      case 401:
      case 403:
        return fail(502, "service-auth", "The transcription service rejected the server's credentials. The site owner needs to check the Groq API key.");
      case 413:
        return fail(413, "file-too-large", "This file is too large for the transcription service. Please upload a file under 25 MB.");
      case 429:
        return fail(429, "rate-limited", "The transcription service is busy right now. Please wait a minute and try again.");
      default:
        return fail(502, "upstream-error", "The transcription service is having trouble right now. Please try again shortly.");
    }
  }

  let result;
  try {
    result = normalizeGroqTranscription(await upstream.json());
  } catch (err) {
    console.error("[transcribe-audio] unexpected response shape", err instanceof Error ? err.message : err);
    return fail(502, "upstream-error", "The transcription service returned an unexpected response. Please try again.");
  }
  if (!result.text && result.segments.length === 0) {
    return fail(422, "no-speech", "No speech was detected in this audio. Try a recording with clearer speech.");
  }
  return Response.json(result, { headers: JSON_HEADERS });
}
