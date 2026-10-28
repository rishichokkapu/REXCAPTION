import { Check, Search, Star } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { LanguageSelect } from "@/components/common/LanguageSelect";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { useLocalList } from "@/hooks/use-local-list";
import {
  FONTS,
  FONT_CATEGORIES,
  countFontsForScript,
  filterFonts,
  fontStack,
  previewWeight,
  type FontEntry,
  type FontFilter,
} from "@/lib/fonts/catalog";
import { loadFont } from "@/lib/fonts/font-loader";
import { PREFERRED_FONT_PATTERN, SCRIPTS, scriptForLanguage, type ScriptId } from "@/lib/fonts/scripts";
import { getLanguage } from "@/lib/languages";
import { cn } from "@/lib/utils";

const PAGE = 48;
/** Below this many fonts we tell the user the script has limited real choices. */
const FEW_FONTS = 15;

type Category = NonNullable<FontFilter["category"]>;

interface FontLibraryProps {
  value: string;
  onPick: (family: string) => void;
  language: string;
  onLanguageChange: (code: string) => void;
}

function cardSample(font: FontEntry, script: ScriptId | null): string {
  if (script) return SCRIPTS[script].sample;
  if (font.scripts.some((s) => s === "latin" || s === "latin-ext" || s === "vietnamese")) return SCRIPTS.latin.sample;
  const own = font.scripts.find((s) => s in SCRIPTS);
  return own ? SCRIPTS[own].sample : SCRIPTS.latin.sample;
}

export function FontLibrary({ value, onPick, language, onLanguageChange }: FontLibraryProps) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<Category>("all");
  const [allScripts, setAllScripts] = useState(false);
  const [limit, setLimit] = useState(PAGE);
  const favorites = useLocalList("rexcaption:font-favorites");
  const recents = useLocalList("rexcaption:font-recents", 24);
  const scrollRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);

  const langScript = scriptForLanguage(language);
  const script = allScripts ? null : langScript;
  const langName = getLanguage(language)?.name ?? "this language";
  const scriptCount = useMemo(() => countFontsForScript(langScript), [langScript]);

  const list = useMemo(
    () =>
      filterFonts(FONTS, {
        query,
        category,
        script,
        favorites: favorites.list,
        recents: recents.list,
        prefer: PREFERRED_FONT_PATTERN[language],
      }),
    [query, category, script, favorites.list, recents.list, language],
  );

  useEffect(() => {
    setLimit(PAGE);
    scrollRef.current?.scrollTo({ top: 0 });
  }, [query, category, script]);

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => entries.some((e) => e.isIntersecting) && setLimit((l) => l + PAGE),
      { root: scrollRef.current, rootMargin: "200px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [list.length, limit]);

  const pick = (family: string) => {
    recents.pushFront(family);
    onPick(family);
  };

  const chips: { id: Category; label: string }[] = [
    { id: "all", label: "All" },
    { id: "favorites", label: `Favourites${favorites.list.length ? ` · ${favorites.list.length}` : ""}` },
    { id: "recent", label: "Recent" },
    ...FONT_CATEGORIES,
  ];

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <label htmlFor="font-language" className="text-xs uppercase tracking-wider text-muted-foreground">
          Caption language
        </label>
        <LanguageSelect id="font-language" value={language} onChange={onLanguageChange} />
        <label className="flex cursor-pointer items-center justify-between gap-3 text-xs text-muted-foreground">
          <span>
            {allScripts
              ? `Showing every font (${FONTS.length})`
              : `${scriptCount} fonts can write ${langName} (${SCRIPTS[langScript].label})`}
          </span>
          <span className="flex items-center gap-2">
            Show all
            <Switch checked={allScripts} onCheckedChange={setAllScripts} aria-label="Show fonts for every script" />
          </span>
        </label>
        {!allScripts && scriptCount < FEW_FONTS && (
          <p className="rounded-lg border border-border bg-surface px-3 py-2 text-[11px] text-muted-foreground">
            Google Fonts only offers {scriptCount} real fonts for {SCRIPTS[langScript].label}, so that's all we list.
          </p>
        )}
      </div>

      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search fonts by name"
          aria-label="Search fonts"
          className="h-10 bg-surface pl-9"
        />
      </div>

      <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1" role="group" aria-label="Font categories">
        {chips.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setCategory(c.id)}
            aria-pressed={category === c.id}
            className={cn(
              "shrink-0 rounded-full border px-3 py-1 text-xs transition-colors",
              category === c.id
                ? "border-gold/70 bg-gold/10 text-gold"
                : "border-border bg-surface text-muted-foreground hover:text-foreground",
            )}
          >
            {c.label}
          </button>
        ))}
      </div>

      <p className="font-mono text-[11px] text-muted-foreground" aria-live="polite">
        {list.length} font{list.length === 1 ? "" : "s"}
      </p>

      <div ref={scrollRef} className="max-h-[440px] overflow-y-auto pr-1">
        {list.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
            {category === "favorites"
              ? "Tap the star on a font to save it here."
              : category === "recent"
                ? "Fonts you pick will appear here."
                : "No fonts match. Try another word or category."}
          </p>
        ) : (
          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
            {list.slice(0, limit).map((font) => (
              <FontCard
                key={font.family}
                font={font}
                sample={cardSample(font, script)}
                selected={font.family === value}
                favorite={favorites.list.includes(font.family)}
                onPick={() => pick(font.family)}
                onToggleFavorite={() => favorites.toggle(font.family)}
              />
            ))}
          </ul>
        )}
        {limit < list.length && <div ref={sentinelRef} className="h-8" aria-hidden="true" />}
      </div>
    </div>
  );
}

interface FontCardProps {
  font: FontEntry;
  sample: string;
  selected: boolean;
  favorite: boolean;
  onPick: () => void;
  onToggleFavorite: () => void;
}

function FontCard({ font, sample, selected, favorite, onPick, onToggleFavorite }: FontCardProps) {
  const ref = useRef<HTMLLIElement>(null);
  const [state, setState] = useState<"idle" | "ready" | "failed">("idle");

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let cancelled = false;
    const io = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      io.disconnect();
      void loadFont(font, "preview", sample).then((ok) => !cancelled && setState(ok ? "ready" : "failed"));
    });
    io.observe(el);
    return () => {
      cancelled = true;
      io.disconnect();
    };
  }, [font, sample]);

  return (
    <li ref={ref} className="relative">
      <button
        type="button"
        onClick={onPick}
        aria-pressed={selected}
        aria-label={`Use font ${font.family}`}
        className={cn(
          "block w-full rounded-lg border px-3 py-2.5 pr-10 text-left transition-colors",
          selected ? "border-gold/70 bg-gold/10" : "border-border bg-surface hover:border-gold/40",
        )}
      >
        <span
          className={cn(
            "block truncate text-lg leading-snug text-foreground transition-opacity",
            state === "idle" && "opacity-40",
          )}
          style={{ fontFamily: fontStack(font.family), fontWeight: previewWeight(font) }}
        >
          {sample}
        </span>
        <span className="mt-0.5 flex items-center gap-1.5 truncate text-[11px] text-muted-foreground">
          {selected && <Check className="size-3 text-gold" aria-hidden="true" />}
          {font.family}
          <span className="capitalize text-muted-foreground/70">· {font.kind}</span>
          {state === "failed" && <span className="text-destructive">· couldn't load</span>}
        </span>
      </button>
      <button
        type="button"
        onClick={onToggleFavorite}
        aria-pressed={favorite}
        aria-label={favorite ? `Remove ${font.family} from favourites` : `Add ${font.family} to favourites`}
        className="absolute right-1.5 top-1.5 grid size-8 place-items-center rounded-md text-muted-foreground hover:text-gold"
      >
        <Star className={cn("size-4", favorite && "fill-gold text-gold")} />
      </button>
    </li>
  );
}
