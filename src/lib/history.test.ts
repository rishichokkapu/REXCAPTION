import { describe, expect, it } from "vitest";
import { COALESCE_MS, createHistory, pushHistory, redoHistory, undoHistory } from "./history";

describe("undo / redo", () => {
  it("undoes and redoes a step", () => {
    let h = pushHistory(createHistory(1), 2, null, 0);
    h = undoHistory(h);
    expect(h.present).toBe(1);
    h = redoHistory(h);
    expect(h.present).toBe(2);
  });

  it("a whole drag (same key, quick moves) is one undo step", () => {
    let h = createHistory(0);
    h = pushHistory(h, 1, "move", 1000);
    h = pushHistory(h, 2, "move", 1100);
    h = pushHistory(h, 3, "move", 1200);
    expect(undoHistory(h).present).toBe(0);
  });

  it("the same key after a pause starts a new step", () => {
    let h = pushHistory(createHistory(0), 1, "move", 1000);
    h = pushHistory(h, 2, "move", 1000 + COALESCE_MS + 1);
    expect(undoHistory(h).present).toBe(1);
  });

  it("a new edit clears redo", () => {
    let h = undoHistory(pushHistory(createHistory(0), 1, null, 0));
    h = pushHistory(h, 5, null, 10);
    expect(h.future).toEqual([]);
  });
});
