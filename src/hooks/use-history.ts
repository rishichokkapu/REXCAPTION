import { useCallback, useState } from "react";
import { createHistory, pushHistory, redoHistory, undoHistory } from "@/lib/history";

/** State with undo/redo. Pass a `key` to merge rapid edits of the same thing into one step. */
export function useHistory<T>(initial: T) {
  const [h, setH] = useState(() => createHistory(initial));

  const set = useCallback((update: (prev: T) => T, key: string | null = null) => {
    setH((cur) => pushHistory(cur, update(cur.present), key, Date.now()));
  }, []);
  const undo = useCallback(() => setH(undoHistory), []);
  const redo = useCallback(() => setH(redoHistory), []);

  return { state: h.present, set, undo, redo, canUndo: h.past.length > 0, canRedo: h.future.length > 0 };
}
