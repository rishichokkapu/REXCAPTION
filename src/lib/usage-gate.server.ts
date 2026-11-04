/**
 * Production UsageGate: verifies the caller's sign-in token and records usage in
 * Lovable Cloud. Usage rows and the free-video limit are written only here, through
 * database functions that only the server may call.
 */
import type { UsageGate } from "./transcribe-audio.server";

export async function createCloudUsageGate(): Promise<UsageGate> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

  return {
    async identify(token) {
      const { data, error } = await supabaseAdmin.auth.getUser(token);
      if (error || !data.user) {
        // An invalid or expired token is a normal "please sign in again".
        if (error && (error.status ?? 0) >= 500) throw new Error(error.message);
        return null;
      }
      return { userId: data.user.id, verified: Boolean(data.user.email_confirmed_at) };
    },

    async begin({ userId, source, fileName, fileBytes, language }) {
      const { data, error } = await supabaseAdmin.rpc("begin_transcription", {
        _user_id: userId,
        _source: source,
        _file_name: fileName,
        _file_bytes: fileBytes,
        _language: language,
      });
      if (error) throw new Error(error.message);
      const r = (data ?? {}) as { allowed?: boolean; id?: string; used?: number; limit?: number };
      if (r.allowed && r.id) return { allowed: true, id: r.id };
      return { allowed: false, used: r.used ?? 0, limit: r.limit ?? 0 };
    },

    async finish(id, { status, errorCode, audioSeconds, language }) {
      const { error } = await supabaseAdmin.rpc("finish_transcription", {
        _id: id,
        _status: status,
        // The database function keeps existing values when these are null.
        _error_code: errorCode as string,
        _audio_seconds: audioSeconds as number,
        _language: language as string,
      });
      if (error) throw new Error(error.message);
    },
  };
}
