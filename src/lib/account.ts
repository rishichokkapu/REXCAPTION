/**
 * Account and free-video rules shared by the account page and Caption Studio.
 * The server enforces the same limit in the `begin_transcription` database function;
 * keep FREE_VIDEO_LIMIT and PENDING_HOLD_MINUTES in sync with it.
 */
export const FREE_VIDEO_LIMIT = 15;
/** A video run still in progress holds a free video for this long. */
export const PENDING_HOLD_MINUTES = 15;

export type UsageSource = "audio" | "video";
export type UsageStatus = "pending" | "success" | "failed";

export interface UsageRow {
  id: string;
  created_at: string;
  source: string;
  status: string;
  file_name: string | null;
  file_bytes: number;
  audio_seconds: number;
  language: string | null;
  error_code: string | null;
}

export interface VideoAllowance {
  limit: number;
  used: number;
  remaining: number;
  unlimited: boolean;
}

function isHeldPending(row: Pick<UsageRow, "status" | "created_at">, now: number): boolean {
  return row.status === "pending" && now - Date.parse(row.created_at) < PENDING_HOLD_MINUTES * 60_000;
}

/** Whether a usage row uses up one of the free videos. Failed runs and audio never do. */
export function countsAgainstFreeVideos(row: Pick<UsageRow, "source" | "status" | "created_at">, now = Date.now()): boolean {
  if (row.source !== "video") return false;
  return row.status === "success" || isHeldPending(row, now);
}

export function videoAllowance(
  rows: Pick<UsageRow, "source" | "status" | "created_at">[],
  { unlimited, now = Date.now() }: { unlimited: boolean; now?: number },
): VideoAllowance {
  const used = rows.filter((r) => countsAgainstFreeVideos(r, now)).length;
  return {
    limit: FREE_VIDEO_LIMIT,
    used,
    remaining: unlimited ? Number.POSITIVE_INFINITY : Math.max(0, FREE_VIDEO_LIMIT - used),
    unlimited,
  };
}

export type UsageOutcome = "counted" | "free" | "not-counted" | "in-progress";

/** How a history row is labelled on the account page. */
export function usageOutcome(row: Pick<UsageRow, "source" | "status" | "created_at">, now = Date.now()): UsageOutcome {
  if (row.status === "pending") return isHeldPending(row, now) ? "in-progress" : "not-counted";
  if (row.status !== "success") return "not-counted";
  return row.source === "video" ? "counted" : "free";
}

/** Only same-site paths are allowed as a post-sign-in destination. */
export function safeRedirect(value: unknown, fallback = "/account"): string {
  if (typeof value !== "string") return fallback;
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return fallback;
  if (value.startsWith("/auth")) return fallback;
  return value;
}

export function signInMethodLabel(user: { app_metadata?: { provider?: string; providers?: string[] } }): string {
  const providers = user.app_metadata?.providers ?? (user.app_metadata?.provider ? [user.app_metadata.provider] : []);
  const labels = providers.map((p) => (p === "google" ? "Google" : p === "email" ? "Email and password" : p));
  return labels.length ? labels.join(" + ") : "Email and password";
}
