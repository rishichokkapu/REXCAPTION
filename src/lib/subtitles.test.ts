import { describe, expect, it } from "vitest";
import {
  applyTranslation,
  cuesToParagraphs,
  formatTimestamp,
  parseTimestamp,
  toSRT,
  toVTT,
  wrapCaption,
  type Cue,
} from "./subtitles";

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

describe("timestamp editing", () => {
  it("parses full SRT and VTT timestamps", () => {
    expect(parseTimestamp("01:02:03,045")).toBe(3_723_045);
    expect(parseTimestamp("01:02:03.045")).toBe(3_723_045);
  });

  it("parses short minute:second forms", () => {
    expect(parseTimestamp("00:02.8")).toBe(2800);
    expect(parseTimestamp("1:05")).toBe(65_000);
  });

  it("rejects invalid timestamps", () => {
    expect(parseTimestamp("1:75")).toBeNull();
    expect(parseTimestamp("abc")).toBeNull();
  });
});

describe("caption line length", () => {
  it("wraps text to the max characters per line", () => {
    expect(wrapCaption("Welcome back to the channel, everyone.", 20, 2)).toBe(
      "Welcome back to the\nchannel, everyone.",
    );
  });

  it("never drops words when the line limit is exceeded", () => {
    expect(wrapCaption("one two three four", 5, 1)).toBe("one two three four");
  });
});

describe("speaker labels", () => {
  const spoken: Cue[] = [
    { id: 1, start: 0, end: 1000, text: "Hi.", speaker: "Priya" },
    { id: 2, start: 1000, end: 2000, text: "Welcome.", speaker: "Priya" },
    { id: 3, start: 2000, end: 3000, text: "Thanks!", speaker: "Arjun" },
  ];

  it("SRT prefixes the speaker name", () => {
    expect(toSRT(spoken.slice(0, 1), { speakers: true })).toContain("\nPriya: Hi.\n");
  });

  it("VTT uses voice tags", () => {
    expect(toVTT(spoken.slice(0, 1), { speakers: true })).toContain("\n<v Priya>Hi.\n");
  });

  it("omits labels when speaker labels are off", () => {
    expect(toSRT(spoken.slice(0, 1))).toContain("\nHi.\n");
  });

  it("paragraphs group consecutive cues by speaker", () => {
    expect(cuesToParagraphs(spoken, true)).toEqual(["Priya: Hi. Welcome.", "Arjun: Thanks!"]);
  });
});
