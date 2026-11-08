<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Architecture rules
- Pages call AI only through `src/lib/services/caption-service.ts` (`CaptionService` interface); swap the stub for a real provider there so pages stay unchanged.
- Subtitle data is `Cue` in `src/lib/subtitles.ts`; SRT/VTT formatting and translation helpers live there as pure functions with tests, so translation must keep cue timestamps.
- Caption styling model and font library live in `src/lib/caption-style.ts`; caption fonts are loaded via the Google Fonts link in `__root.tsx`, so add new fonts in both places.
- Sample/preview content lives only in `src/lib/sample-data.ts` so it can be removed cleanly when real data arrives.
- Shared shell (header/footer/Toaster) is in `src/routes/__root.tsx`; each feature is its own route file.
- The animated golden background is a framework-free canvas engine in `src/lib/gold-waves/engine.ts`, mounted once in `__root.tsx` via `GoldWaveBackground`; it reads gold colour tokens from CSS, pauses when the tab is hidden, and draws a still frame for reduced motion, so keep page sections free of their own background animations.
- Background characters come from `src/lib/gold-waves/glyphs.ts`; its `glyphFontsUrl()` loads each script's font subset to exactly those characters, so add new scripts/characters only there.
- The home headline animation lives in `src/components/home/FlowingHeadline.tsx` with timing utilities in `styles.css`; its stagger constant must match the CSS delay.
- Caption Editor modes: `BeginnerControls.tsx` holds only the original simple controls and edits via `patchShared`; every new font/typography/layout control goes in Advanced (`AdvancedStyleControls.tsx`, Fonts tab, line scope), so Beginner stays unchanged and never erases per-line Advanced styling.
- Audio transcription runs through the server route `src/routes/api/transcribe-audio.ts` (logic in `src/lib/transcribe-audio.server.ts`, shared contract/validation in `src/lib/transcription.ts`); this is a TanStack server route, not a Supabase Edge Function, so the Groq key stays in `process.env` on the server and the browser only calls the route via `transcription-client.ts`.
- Video Captions extract the sound in the browser (`src/lib/media/extract-video-audio.ts`, Web Audio → 16 kHz mono WAV) and send it to the same `/api/transcribe-audio` route with `source=video`; the server runs on Cloudflare Workers where FFmpeg can't run, so never add a second transcription backend. Shared limits/WAV helpers live in `src/lib/video-captions.ts`.
- Libraries loaded only at startup by `src/start.ts` (e.g. `@supabase/supabase-js`) are listed in `optimizeDeps.include` in `vite.config.ts`, so the dev preview never reloads mid-session with two React copies and goes blank.
- Accounts: browser auth state comes only from `AuthProvider` (`src/components/auth/`), protected pages live under `src/routes/_authenticated/`; the transcription route verifies the bearer token server-side and reserves/finalizes usage through service-only SQL functions (`begin_transcription`/`finish_transcription` via `src/lib/usage-gate.server.ts`), so clients can read but never write usage or roles. Free-video limits live in `src/lib/account.ts`.
- Email verification uses the standard confirmation link; `VERIFICATION_CODE_IN_EMAIL` in `src/routes/auth.tsx` enables the 6-digit code entry once branded auth emails include the code.
