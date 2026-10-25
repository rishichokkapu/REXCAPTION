import { useEffect, useState } from "react";
import { FileDrop } from "@/components/common/FileDrop";
import { UPLOAD_RULES, formatBytes, validateUpload } from "@/lib/caption-settings";
import { formatDuration } from "@/lib/subtitles";

interface MediaInfo {
  duration: number | null;
  width: number | null;
  height: number | null;
}

/** Reads duration/resolution locally from the browser — nothing leaves the device. */
function useMediaInfo(file: File | null, kind: "audio" | "video"): MediaInfo | null {
  const [info, setInfo] = useState<MediaInfo | null>(null);
  useEffect(() => {
    setInfo(null);
    if (!file) return;
    const url = URL.createObjectURL(file);
    const el = document.createElement(kind);
    el.preload = "metadata";
    const done = () => {
      setInfo({
        duration: Number.isFinite(el.duration) ? el.duration * 1000 : null,
        width: el instanceof HTMLVideoElement && el.videoWidth ? el.videoWidth : null,
        height: el instanceof HTMLVideoElement && el.videoHeight ? el.videoHeight : null,
      });
    };
    el.addEventListener("loadedmetadata", done);
    el.addEventListener("error", () => setInfo({ duration: null, width: null, height: null }));
    el.src = url;
    return () => {
      el.removeAttribute("src");
      URL.revokeObjectURL(url);
    };
  }, [file, kind]);
  return info;
}

interface MediaUploadProps {
  kind: "audio" | "video";
  file: File | null;
  onFile: (file: File | null) => void;
}

export function MediaUpload({ kind, file, onFile }: MediaUploadProps) {
  const [error, setError] = useState<string | null>(null);
  const info = useMediaInfo(file, kind);
  const rule = UPLOAD_RULES[kind];

  const handle = (f: File | null) => {
    if (!f) {
      setError(null);
      onFile(null);
      return;
    }
    const problem = validateUpload(kind, f);
    setError(problem);
    if (!problem) onFile(f);
  };

  const ext = file?.name.split(".").pop()?.toUpperCase();
  const meta = file && (
    <dl className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5">
      <div className="flex gap-1">
        <dt className="sr-only">Format</dt>
        <dd>{ext ?? file.type}</dd>
      </div>
      <div className="flex gap-1">
        <dt className="sr-only">Size</dt>
        <dd>{formatBytes(file.size)}</dd>
      </div>
      <div className="flex gap-1">
        <dt>Length</dt>
        <dd>{info ? (info.duration ? formatDuration(info.duration) : "unknown") : "reading…"}</dd>
      </div>
      {info?.width && info.height && (
        <div className="flex gap-1">
          <dt className="sr-only">Resolution</dt>
          <dd>
            {info.width}×{info.height}
          </dd>
        </div>
      )}
      <div className="basis-full text-gold/80">Selected on this device · not uploaded</div>
    </dl>
  );

  return (
    <FileDrop
      accept={rule.accept}
      hint={rule.hint}
      file={file}
      onFile={handle}
      label={kind === "audio" ? "Upload audio file" : "Upload video file"}
      meta={meta}
      error={error}
    />
  );
}
