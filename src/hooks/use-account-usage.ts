import { useQuery } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import { videoAllowance, type UsageRow, type VideoAllowance } from "@/lib/account";

export const accountUsageKey = (userId: string | undefined) => ["account-usage", userId ?? "signed-out"] as const;

export interface AccountUsage {
  history: UsageRow[];
  allowance: VideoAllowance;
}

/** The signed-in account's usage history and free videos left (read with the user's own permissions). */
export function useAccountUsage(userId: string | undefined) {
  return useQuery({
    queryKey: accountUsageKey(userId),
    enabled: Boolean(userId),
    queryFn: async (): Promise<AccountUsage> => {
      const [history, videos, owner] = await Promise.all([
        supabase
          .from("transcription_usage")
          .select("id, created_at, source, status, file_name, file_bytes, audio_seconds, language, error_code")
          .order("created_at", { ascending: false })
          .limit(100),
        supabase.from("transcription_usage").select("source, status, created_at").eq("source", "video").limit(1000),
        supabase.rpc("has_role", { _user_id: userId!, _role: "admin" }),
      ]);
      if (history.error) throw history.error;
      if (videos.error) throw videos.error;
      return {
        history: history.data ?? [],
        allowance: videoAllowance(videos.data ?? [], { unlimited: owner.data === true }),
      };
    },
  });
}
