# REXCAPTION Video Editing Studio

## Build
- Extend the existing Editor while preserving its Beginner/Advanced modes, typography tools, theme, logo, and shared caption document.
- Add local video/audio opening, synchronized playback, a seekable caption timeline with move/trim/split/merge/duplicate actions, zoomable ruler, and a waveform when the browser can decode the media.
- Let Audio Transcription and Video Captions hand real timed results into the Editor; support SRT/VTT import and export from the edited timeline.
- Add practical keyboard shortcuts and local autosave/recovery for caption work; clearly indicate that the source media must be reopened if it cannot be saved locally.

## Technical details
- Keep timeline transformations pure in `src/lib/timeline.ts` and cover them with unit tests.
- Use browser media APIs for local preview and waveform; do not introduce a second transcription backend or server FFmpeg path.
- Keep rendered video export disabled and clearly labeled because no video renderer exists.
