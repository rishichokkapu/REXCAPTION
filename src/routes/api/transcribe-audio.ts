import { createFileRoute } from "@tanstack/react-router";

/**
 * POST multipart/form-data { file, language?, source? } → normalized transcript JSON.
 * Requires `Authorization: Bearer <sign-in token>` from a verified account.
 */
export const Route = createFileRoute("/api/transcribe-audio")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { handleTranscribeRequest } = await import("@/lib/transcribe-audio.server");
        const { createCloudUsageGate } = await import("@/lib/usage-gate.server");
        let usage = null;
        try {
          usage = await createCloudUsageGate();
        } catch (err) {
          console.error("[transcribe-audio] accounts unavailable", err instanceof Error ? err.message : err);
        }
        return handleTranscribeRequest(request, { apiKey: process.env["GROQ_API_KEY"], usage });
      },
    },
  },
});
