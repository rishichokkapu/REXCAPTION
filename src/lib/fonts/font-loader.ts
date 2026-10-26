/** Browser-only on-demand font loading. Call from effects or event handlers. */
import { fontCssUrls, previewWeight, type FontEntry } from "./catalog";

const sheets = new Map<string, Promise<void>>();
const ready = new Map<string, Promise<boolean>>();

function addStylesheet(href: string): Promise<void> {
  let p = sheets.get(href);
  if (!p) {
    p = new Promise<void>((resolve, reject) => {
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = href;
      link.onload = () => resolve();
      link.onerror = () => reject(new Error(`Failed to load ${href}`));
      document.head.appendChild(link);
    });
    sheets.set(href, p);
  }
  return p;
}

/**
 * Loads a font and resolves true once its glyphs for `sample` are usable.
 * Resolves false (never throws) when the font can't be fetched.
 */
export function loadFont(font: FontEntry, mode: "preview" | "full", sample: string): Promise<boolean> {
  const key = `${font.family}|${mode}|${sample}`;
  let p = ready.get(key);
  if (!p) {
    const [main, ...extra] = fontCssUrls(font, mode);
    // Optional italic sheet: failures are ignored.
    extra.forEach((u) => void addStylesheet(u).catch(() => undefined));
    p = addStylesheet(main!)
      .then(() => document.fonts.load(`${previewWeight(font)} 32px "${font.family}"`, sample))
      .then((faces) => faces.length > 0)
      .catch(() => false);
    ready.set(key, p);
  }
  return p;
}
