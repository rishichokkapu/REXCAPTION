import { useEffect, useMemo, useState } from "react";
import type { Cue } from "@/lib/subtitles";

/** Simulated playback clock over sample cues (UI preview only). */
export function useSamplePlayback(cues: Cue[], initiallyPlaying = true) {
  const total = cues.at(-1)?.end ?? 0;
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(initiallyPlaying);

  useEffect(() => {
    if (!playing || total === 0) return;
    const id = window.setInterval(() => {
      setTime((t) => (t + 100 >= total ? 0 : t + 100));
    }, 100);
    return () => window.clearInterval(id);
  }, [playing, total]);

  const { cue, activeWord } = useMemo(() => {
    const current: Cue = cues.find((c) => time >= c.start && time < c.end) ??
      cues[0] ?? { id: 0, start: 0, end: 1, text: "" };
    const words = current.text.split(" ").length;
    const progress = (time - current.start) / (current.end - current.start);
    return { cue: current, activeWord: Math.min(words - 1, Math.floor(progress * words)) };
  }, [cues, time]);

  return { time, total, playing, setPlaying, setTime, cue, activeWord };
}
