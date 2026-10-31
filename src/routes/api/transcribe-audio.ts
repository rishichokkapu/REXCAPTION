import { createFileRoute } from "@tanstack/react-router";

/** POST multipart/form-data { file, language? } → normalized transcript JSON. */
export const Route = createFileRoute("/api/transcribe-audio")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { handleTranscribeRequest } = await import("@/lib/transcribe-audio.server");
        return handleTranscribeRequest(request, { apiKey: process.env["GROQ_API_KEY"] });
      },
    },
  },
});
