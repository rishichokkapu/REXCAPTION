/**
 * Browser-side Video Captions flow:
 * check the video → extract its sound (16 kHz mono WAV) → send it to the existing
 * /api/transcribe-audio endpoint → return the real transcript with original-video timestamps.
 */
import { extractVideoAudio, readVideoDuration, VideoAudioError } from "../media/extract-video-audio";
import {
  checkTranscriptionLanguage,
  TRANSCRIBE_MAX_BYTES,
  validateTranscriptionFile,
  type TranscriptionResult,
} from "../transcription";
import { fileExtension, validateVideoDuration, validateVideoFile } from "../video-captions";
import { requestTranscription, TranscriptionError } from "./transcription-client";

export type VideoStage = "checking" | "extracting" | "transcribing";

export interface VideoCaptionRequest {
  file: File;
  language: string;
  signal?: AbortSignal | undefined;
  onStage?: (stage: VideoStage) => void;
}

export interface VideoCaptionResult extends TranscriptionResult {
  /** Video length in seconds, when known. */
  videoDuration: number | null;
  /** "extracted" = sound pulled out in the browser; "original" = the video itself was sent. */
  audioMethod: "extracted" | "original";
  /** Size of what was uploaded for transcription. */
  uploadedBytes: number;
}

export async function captionVideoFile(req: VideoCaptionRequest): Promise<VideoCaptionResult> {
  const { file, language, signal, onStage } = req;
  const fileProblem = validateVideoFile(file);
  if (fileProblem) throw new TranscriptionError(fileProblem.code, fileProblem.message);
  const languageProblem = checkTranscriptionLanguage(language);
  if (languageProblem) throw new TranscriptionError("unsupported-language", languageProblem);

  onStage?.("checking");
  const metaDuration = await readVideoDuration(file);
  const lengthProblem = validateVideoDuration(metaDuration);
  if (lengthProblem) throw new TranscriptionError(lengthProblem.code, lengthProblem.message);
  if (signal?.aborted) throw new TranscriptionError("cancelled", "Video captioning was cancelled.");

  onStage?.("extracting");
  let upload: File;
  let audioMethod: VideoCaptionResult["audioMethod"] = "extracted";
  let audioDuration: number | null = null;
  try {
    const extracted = await extractVideoAudio(file, signal);
    upload = extracted.file;
    audioDuration = extracted.duration;
  } catch (err) {
    if (!(err instanceof VideoAudioError)) throw err;
    if (err.code === "cancelled") throw new TranscriptionError("cancelled", err.message);
    // The transcription service can read MP4/WEBM itself; use that when this browser can't decode the sound.
    const ext = fileExtension(file.name);
    const canSendOriginal = err.code === "no-audio-track" && (ext === "mp4" || ext === "webm") && file.size <= TRANSCRIBE_MAX_BYTES;
    if (!canSendOriginal) throw new TranscriptionError(err.code, err.message);
    upload = file;
    audioMethod = "original";
  }

  const decodedProblem = validateVideoDuration(audioDuration);
  if (decodedProblem) throw new TranscriptionError(decodedProblem.code, decodedProblem.message);
  const uploadProblem = validateTranscriptionFile(upload);
  if (uploadProblem?.code === "file-too-large") {
    throw new TranscriptionError(
      "file-too-large",
      "The sound from this video is larger than the 25 MB transcription limit. Please upload a shorter video.",
    );
  }
  if (uploadProblem) throw new TranscriptionError(uploadProblem.code, uploadProblem.message);

  onStage?.("transcribing");
  let result: TranscriptionResult;
  try {
    result = await requestTranscription({ file: upload, language, signal, source: "video" });
  } catch (err) {
    // When the original video was sent, "unreadable audio" almost always means it has no sound track.
    if (audioMethod === "original" && err instanceof TranscriptionError && err.code === "unreadable-audio") {
      throw new TranscriptionError(
        "no-audio-track",
        "We couldn't find any sound in this video. Check that it has an audio track, or export it as MP4 (H.264 with AAC audio) and try again.",
      );
    }
    throw err;
  }
  return {
    ...result,
    videoDuration: metaDuration ?? audioDuration ?? result.duration,
    audioMethod,
    uploadedBytes: upload.size,
  };
}
