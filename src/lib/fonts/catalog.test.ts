import { describe, expect, it } from "vitest";
import { FONTS, countFontsForScript, filterFonts, supportsScript } from "./catalog";

describe("font library", () => {
  it("has 500+ fonts for English", () => {
    expect(countFontsForScript("latin")).toBeGreaterThanOrEqual(500);
  });

  it("the Telugu filter only lists fonts that can draw Telugu", () => {
    const list = filterFonts(FONTS, { script: "telugu" });
    expect(list.length).toBeGreaterThan(0);
    expect(list.every((f) => supportsScript(f, "telugu"))).toBe(true);
  });

  it("search matches family names case-insensitively", () => {
    const list = filterFonts(FONTS, { query: "montSERRAT" });
    expect(list.map((f) => f.family)).toContain("Montserrat");
  });

  it("favourites show only saved fonts", () => {
    const list = filterFonts(FONTS, { category: "favorites", favorites: ["Anton", "Caveat"] });
    expect(list.map((f) => f.family).sort()).toEqual(["Anton", "Caveat"]);
  });

  it("recent keeps most-recent-first order", () => {
    const list = filterFonts(FONTS, { category: "recent", recents: ["Caveat", "Anton"] });
    expect(list.map((f) => f.family)).toEqual(["Caveat", "Anton"]);
  });
});
