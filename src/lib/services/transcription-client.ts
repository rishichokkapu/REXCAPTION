/** Browser-side caller for the secure /api/transcribe-audio endpoint. Sends the visitor's sign-in token. */
import { supabase } from "@/integrations/supabase/client";
import {
  TRANSCRIBE_ENDPOINT,
  checkTranscriptionLanguage,
  validateTranscriptionFile,
  type TranscriptionErrorBody,
  type TranscriptionErrorCode,
  type TranscriptionResult,
  type TranscriptionSource,
} from "../transcription";

export class TranscriptionError extends Error {
  constructor(
    public readonly code: TranscriptionErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "TranscriptionError";
  }
}

export async function requestTranscription(req: {
  file: File;
  language: string;
  signal?: AbortSignal | undefined;
  source?: TranscriptionSource;
}): Promise<TranscriptionResult> {
  const fileProblem = validateTranscriptionFile(req.file);
  if (fileProblem) throw new TranscriptionError(fileProblem.code, fileProblem.message);
  const languageProblem = checkTranscriptionLanguage(req.language);
  if (languageProblem) throw new TranscriptionError("unsupported-language", languageProblem);

  const { data: auth } = await supabase.auth.getSession();
  const token = auth.session?.access_token;
  if (!token) throw new TranscriptionError("unauthenticated", "Please sign in to use transcription.");

  const body = new FormData();
  body.append("file", req.file, req.file.name);
  body.append("language", req.language);
  if (req.source === "video") body.append("source", "video");

  let res: Response;
  try {
    res = await fetch(TRANSCRIBE_ENDPOINT, {
      method: "POST",
      body,
      headers: { Authorization: `Bearer ${token}` },
      signal: req.signal ?? null,
    });
  } catch (err) {
    if (req.signal?.aborted) throw new TranscriptionError("cancelled", "Transcription was cancelled.");
    throw new TranscriptionError("network", "We couldn't upload your file. Check your internet connection and try again.");
  }

  const payload: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    const error = (payload as Partial<TranscriptionErrorBody> | null)?.error;
    throw new TranscriptionError(
      error?.code ?? "upstream-error",
      error?.message ?? `Transcription failed (error ${res.status}). Please try again.`,
    );
  }
  if (!payload || typeof payload !== "object" || !Array.isArray((payload as TranscriptionResult).segments)) {
    throw new TranscriptionError("upstream-error", "The server returned an unexpected response. Please try again.");
  }
  return payload as TranscriptionResult;
}
