import { describe, expect, it } from "vitest";
import { DEFAULT_CAPTION_STYLE } from "./caption-style";
import {
  activeCues,
  addCueAfter,
  applyStylePatch,
  clampCenter,
  clampFontSize,
  moveLayer,
  patchShared,
  presetPatch,
  removeCue,
  scaledFontSize,
  snapToCenter,
  updateCue,
  type EditorDoc,
} from "./editor-doc";

const doc: EditorDoc = {
  base: DEFAULT_CAPTION_STYLE,
  cues: [
    { id: 1, start: 0, end: 1000, text: "One" },
    { id: 2, start: 1000, end: 2000, text: "Two", style: { textColor: "#FF0000", fontSize: 30 } },
  ],
};

describe("styling scope", () => {
  it("line scope changes only the selected line", () => {
    const next = applyStylePatch(doc, "line", 1, { fontFamily: "Anton" });
    expect(next.cues[0]!.style?.fontFamily).toBe("Anton");
    expect(next.cues[1]!.style?.fontFamily).toBeUndefined();
    expect(next.base.fontFamily).toBe("Montserrat");
  });

  it("bulk change also clears that key from line overrides so every line changes", () => {
    const next = applyStylePatch(doc, "all", null, { textColor: "#00E5FF" });
    expect(next.base.textColor).toBe("#00E5FF");
    expect(next.cues[1]!.style).toEqual({ fontSize: 30 });
  });

  it("presets never move the caption", () => {
    const p = presetPatch({ fontFamily: "Anton", x: 10, y: 10 } as never);
    expect(p).not.toHaveProperty("x");
    expect(p).not.toHaveProperty("y");
  });
});

describe("dragging and resizing", () => {
  it("keeps a 40%-wide caption inside the frame", () => {
    expect(clampCenter(5, 99, 40, 10)).toEqual({ x: 20, y: 95 });
  });

  it("snaps to the centre line within 1.5%", () => {
    expect(snapToCenter(51.2)).toEqual({ value: 50, snapped: true });
    expect(snapToCenter(52)).toEqual({ value: 52, snapped: false });
  });

  it("handle drag scales size by distance ratio, within 12–160", () => {
    expect(scaledFontSize(40, 100, 150)).toBe(60);
    expect(scaledFontSize(40, 100, 1000)).toBe(160);
    expect(clampFontSize(3)).toBe(12);
  });
});

describe("caption lines", () => {
  it("adds a 2 s line right after the chosen one with a fresh id", () => {
    const { doc: next, id } = addCueAfter(doc, 1);
    expect(id).toBe(3);
    expect(next.cues.map((c) => c.id)).toEqual([1, 3, 2]);
    expect(next.cues[1]).toMatchObject({ start: 1000, end: 3000 });
  });

  it("edits text without touching the line's style", () => {
    const next = updateCue(doc, 2, { text: "Changed" });
    expect(next.cues[1]!.text).toBe("Changed");
    expect(next.cues[1]!.style).toEqual(doc.cues[1]!.style);
  });

  it("removes a line", () => {
    expect(removeCue(doc, 1).cues.map((c) => c.id)).toEqual([2]);
  });

  it("layers stay between 0 and 9 and the top layer renders last", () => {
    let d = moveLayer(doc, 1, -1);
    expect(d.cues[0]!.layer).toBe(0);
    d = { ...d, cues: d.cues.map((c) => ({ ...c, start: 0, end: 5000 })) };
    d = moveLayer(d, 1, 1);
    expect(activeCues(d.cues, 100).map((c) => c.id)).toEqual([2, 1]);
  });
});

describe("Beginner mode keeps Advanced work", () => {
  it("panel edits change the shared style but not a line's own colour", () => {
    const next = patchShared(doc, null, { textColor: "#00E5FF" });
    expect(next.base.textColor).toBe("#00E5FF");
    expect(next.cues[1]!.style).toEqual({ textColor: "#FF0000", fontSize: 30 });
  });

  it("dragging a line with its own size changes that line's size only", () => {
    const next = patchShared(doc, 2, { fontSize: 50, y: 40 });
    expect(next.cues[1]!.style).toEqual({ textColor: "#FF0000", fontSize: 50 });
    expect(next.base.fontSize).toBe(DEFAULT_CAPTION_STYLE.fontSize);
    expect(next.base.y).toBe(40);
  });
});
