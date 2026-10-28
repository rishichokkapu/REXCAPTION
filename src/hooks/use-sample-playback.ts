import { useEffect, useMemo, useState } from "react";
import { BCP47, countWords, detectScript } from "@/lib/caption-layout";
import type { Cue } from "@/lib/subtitles";

/** Simulated playback clock over sample cues (UI preview only). */
export function useSamplePlayback(cues: Cue[], initiallyPlaying = true) {
  const total = cues.reduce((max, c) => Math.max(max, c.end), 0);
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(initiallyPlaying);

  useEffect(() => {
    if (!playing || total === 0) return;
    const id = window.setInterval(() => {
      setTime((t) => (t + 100 >= total ? 0 : t + 100));
    }, 100);
    return () => window.clearInterval(id);
  }, [playing, total]);

  const { cue, activeWord, active } = useMemo(() => {
    const found = cues.find((c) => time >= c.start && time < c.end);
    const current: Cue = found ?? cues[0] ?? { id: 0, start: 0, end: 1, text: "" };
    const words = countWords(current.text, BCP47[detectScript(current.text)]);
    const span = Math.max(1, current.end - current.start);
    const progress = (time - current.start) / span;
    return {
      cue: current,
      active: Boolean(found),
      activeWord: Math.max(0, Math.min(words - 1, Math.floor(progress * words))),
    };
  }, [cues, time]);

  /** `active` is false while the clock sits in a gap between cues. */
  return { time, total, playing, setPlaying, setTime, cue, activeWord, active };
}
