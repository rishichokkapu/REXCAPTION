import { describe, expect, it } from "vitest";
import { applyTranslation, formatTimestamp, toSRT, toVTT, type Cue } from "./subtitles";

const cues: Cue[] = [
  { id: 1, start: 0, end: 2800, text: "Hello" },
  { id: 2, start: 3_723_045, end: 3_725_000, text: "World" },
];

describe("subtitle formatting", () => {
  it("SRT timestamps use a comma before milliseconds", () => {
    expect(formatTimestamp(3_723_045, ",")).toBe("01:02:03,045");
  });

  it("VTT timestamps use a dot before milliseconds", () => {
    expect(formatTimestamp(3_723_045, ".")).toBe("01:02:03.045");
  });

  it("SRT output numbers cues starting at 1", () => {
    expect(toSRT(cues)).toBe(
      "1\n00:00:00,000 --> 00:00:02,800\nHello\n\n2\n01:02:03,045 --> 01:02:05,000\nWorld\n",
    );
  });

  it("VTT output starts with the WEBVTT header", () => {
    expect(toVTT(cues).startsWith("WEBVTT\n\n00:00:00.000 --> 00:00:02.800\nHello")).toBe(true);
  });

  it("translation keeps every original timestamp", () => {
    const translated = applyTranslation(cues, ["नमस्ते", "दुनिया"]);
    expect(translated.map((c) => [c.start, c.end])).toEqual([
      [0, 2800],
      [3_723_045, 3_725_000],
    ]);
    expect(translated[1]?.text).toBe("दुनिया");
  });
});
