import { describe, expect, it } from "vitest";
import { countsAgainstFreeVideos, FREE_VIDEO_LIMIT, safeRedirect, usageOutcome, videoAllowance } from "./account";

const now = Date.parse("2026-11-03T10:00:00Z");
const ago = (minutes: number) => new Date(now - minutes * 60_000).toISOString();
const row = (source: string, status: string, minutesAgo = 60) => ({ source, status, created_at: ago(minutesAgo) });

describe("free video allowance", () => {
  it("gives each verified account 15 free videos", () => {
    expect(FREE_VIDEO_LIMIT).toBe(15);
    expect(videoAllowance([], { unlimited: false, now })).toMatchObject({ used: 0, remaining: 15 });
  });

  it("counts only successful video runs; failed runs are free", () => {
    const rows = [row("video", "success"), row("video", "success"), row("video", "failed"), row("video", "failed")];
    expect(videoAllowance(rows, { unlimited: false, now })).toMatchObject({ used: 2, remaining: 13 });
  });

  it("never counts Audio Transcription", () => {
    const rows = Array.from({ length: 20 }, () => row("audio", "success"));
    expect(videoAllowance(rows, { unlimited: false, now }).remaining).toBe(15);
  });

  it("stops at zero after 15 successful videos", () => {
    const rows = Array.from({ length: 16 }, () => row("video", "success"));
    expect(videoAllowance(rows, { unlimited: false, now })).toMatchObject({ used: 16, remaining: 0 });
  });

  it("gives the owner account unlimited videos", () => {
    const rows = Array.from({ length: 30 }, () => row("video", "success"));
    expect(videoAllowance(rows, { unlimited: true, now }).remaining).toBe(Number.POSITIVE_INFINITY);
  });

  it("holds a video only while a run is in progress (15 minutes)", () => {
    expect(countsAgainstFreeVideos(row("video", "pending", 5), now)).toBe(true);
    expect(countsAgainstFreeVideos(row("video", "pending", 20), now)).toBe(false);
  });
});

describe("history labels", () => {
  it("labels each row by whether it used a free video", () => {
    expect(usageOutcome(row("video", "success"), now)).toBe("counted");
    expect(usageOutcome(row("audio", "success"), now)).toBe("free");
    expect(usageOutcome(row("video", "failed"), now)).toBe("not-counted");
    expect(usageOutcome(row("video", "pending", 1), now)).toBe("in-progress");
  });
});

describe("post-sign-in destination", () => {
  it("only allows paths on this site", () => {
    expect(safeRedirect("/studio")).toBe("/studio");
    expect(safeRedirect("https://evil.example")).toBe("/account");
    expect(safeRedirect("//evil.example")).toBe("/account");
    expect(safeRedirect(undefined)).toBe("/account");
  });
});
