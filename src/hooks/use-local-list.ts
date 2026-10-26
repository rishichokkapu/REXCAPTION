import { useCallback, useEffect, useState } from "react";

/** A small string list remembered on this device (e.g. favourite fonts). */
export function useLocalList(storageKey: string, max = 200) {
  const [list, setList] = useState<string[]>([]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(storageKey);
      const parsed: unknown = raw ? JSON.parse(raw) : [];
      if (Array.isArray(parsed)) setList(parsed.filter((v): v is string => typeof v === "string").slice(0, max));
    } catch {
      /* ignore unreadable storage */
    }
  }, [storageKey, max]);

  const save = useCallback(
    (next: string[]) => {
      setList(next);
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        /* storage full or blocked — keep in memory */
      }
    },
    [storageKey],
  );

  const toggle = useCallback(
    (item: string) => save(list.includes(item) ? list.filter((v) => v !== item) : [item, ...list].slice(0, max)),
    [list, max, save],
  );
  const pushFront = useCallback(
    (item: string) => save([item, ...list.filter((v) => v !== item)].slice(0, max)),
    [list, max, save],
  );

  return { list, toggle, pushFront };
}
