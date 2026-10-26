/**
 * Regenerates src/lib/fonts/catalog.generated.ts from the official Google Fonts
 * metadata, so every font in the editor is a real, loadable family.
 *
 *   bun scripts/generate-font-catalog.ts
 *
 * To grow the library, raise LATIN_LIMIT or add scripts to SCRIPT_SUBSETS.
 */
import { writeFileSync } from "node:fs";

const LATIN_LIMIT = 800;

/** Google Fonts subsets we expose as caption scripts. */
const SCRIPT_SUBSETS = [
  "latin",
  "latin-ext",
  "vietnamese",
  "devanagari",
  "telugu",
  "tamil",
  "kannada",
  "malayalam",
  "bengali",
  "gujarati",
  "gurmukhi",
  "oriya",
  "arabic",
  "ol-chiki",
  "meetei-mayek",
  "sinhala",
  "cyrillic",
  "greek",
  "hebrew",
  "thai",
  "japanese",
  "korean",
  "chinese-simplified",
] as const;
const NON_LATIN = new Set(SCRIPT_SUBSETS.filter((s) => !["latin", "latin-ext", "vietnamese"].includes(s)));

interface Meta {
  family: string;
  category: string;
  stroke: string | null;
  classifications: string[];
  subsets: string[];
  fonts: Record<string, unknown>;
  axes: { tag: string; min: number; max: number }[];
  popularity: number;
  dateAdded: string;
  primaryScript: string;
}

const CINEMATIC = new Set([
  "Bebas Neue", "Anton", "Oswald", "Montserrat", "Poppins", "Bangers", "Cinzel", "Cinzel Decorative",
  "Playfair Display", "League Spartan", "Archivo Black", "Teko", "Russo One", "Black Ops One", "Staatliches",
  "Bungee", "Righteous", "Luckiest Guy", "Titan One", "Permanent Marker", "Abril Fatface", "Big Shoulders Display",
  "Barlow Condensed", "Fjalla One", "Alfa Slab One", "Passion One", "Kanit", "Rubik", "Unbounded", "Syne",
  "Orbitron", "Audiowide", "Monoton", "Bowlby One", "Bowlby One SC", "Lilita One", "Paytone One", "Chakra Petch",
  "Saira Condensed", "Antonio", "Six Caps", "Limelight", "Marcellus", "Cormorant Garamond", "Prata",
  "DM Serif Display", "Bodoni Moda", "Rye", "Creepster", "Bungee Inline", "Bungee Shade", "Rubik Mono One",
  "Dela Gothic One", "Archivo Narrow", "Roboto Condensed", "League Gothic", "Pathway Gothic One", "Sora",
  "Space Grotesk", "Exo 2", "Michroma", "Tomorrow", "Rajdhani", "Saira", "Bricolage Grotesque", "Familjen Grotesk",
  "Instrument Serif", "Gloock", "Fraunces", "Yeseva One", "Shrikhand", "Bungee Spice", "Climate Crisis",
  "Big Shoulders Stencil", "Stardos Stencil", "Allerta Stencil", "Wallpoet", "Faster One", "Racing Sans One",
  "Knewave", "Sigmar One", "Sigmar", "Ultra", "Holtwood One SC", "Graduate", "Chivo", "Work Sans", "Inter Tight",
]);
const MODERN = new Set([
  "Inter", "Manrope", "DM Sans", "Outfit", "Sora", "Plus Jakarta Sans", "Urbanist", "Lexend", "Space Grotesk",
  "Figtree", "Onest", "Albert Sans", "Red Hat Display", "Jost", "Kumbh Sans", "Epilogue", "Syne", "Raleway",
  "Quicksand", "Comfortaa", "Questrial", "Josefin Sans", "Montserrat", "Poppins", "Work Sans", "Nunito Sans",
  "Mulish", "Karla", "Rubik", "Archivo", "Be Vietnam Pro", "Hanken Grotesk", "Schibsted Grotesk", "Instrument Sans",
  "Geist", "Inter Tight", "Public Sans", "Readex Pro", "Wix Madefor Display", "Gantari", "Lato", "Sen", "Mona Sans",
  "Funnel Display", "Funnel Sans", "Host Grotesk", "Afacad", "Golos Text", "Unbounded", "Lexend Deca", "Tenor Sans",
]);
const FORMAL = new Set([
  "Roboto", "Open Sans", "Lato", "Source Sans 3", "IBM Plex Sans", "Noto Sans", "Libre Franklin", "Work Sans",
  "Inter", "PT Sans", "Merriweather Sans", "Fira Sans", "Libre Baskerville", "EB Garamond", "Cormorant Garamond",
  "Crimson Text", "Lora", "Merriweather", "Playfair Display", "Spectral", "Source Serif 4", "Noto Serif",
]);
const BOLD = new Set([
  "Anton", "Bebas Neue", "Archivo Black", "Oswald", "Alfa Slab One", "Titan One", "Passion One", "Bowlby One",
  "Rubik Mono One", "Dela Gothic One", "Black Han Sans", "Russo One", "Paytone One", "Lilita One", "Bungee",
  "League Gothic", "Teko", "Fjalla One", "Staatliches", "Abril Fatface", "Ultra", "Sigmar One", "Shrikhand",
]);
const CUTE = new Set([
  "Fredoka", "Baloo 2", "Comic Neue", "Bubblegum Sans", "Chewy", "Sniglet", "Gluten", "Mochiy Pop One",
  "Kiwi Maru", "Patrick Hand", "Itim", "Short Stack", "Schoolbell", "Coming Soon", "Grandstander", "Chicle",
  "Pangolin", "Delius", "Mali", "Sriracha", "Gaegu", "Hachi Maru Pop", "Dongle", "Jua", "Single Day", "Poor Story",
  "Yusei Magic", "Darumadrop One", "Playpen Sans", "Sour Gummy", "Coiny", "Modak", "Boogaloo", "Lemon",
  "Cherry Bomb One", "Mochiy Pop P One", "Rammetto One", "Ranchers", "Gochi Hand", "Indie Flower", "Love Ya Like A Sister",
  "Cherry Cream Soda", "Fuzzy Bubbles", "Grape Nuts", "Varela Round", "Nunito", "M PLUS Rounded 1c", "Kosugi Maru",
  "Happy Monkey", "Dynapuff", "DynaPuff", "Bubblegum", "Original Surfer", "Luckiest Guy", "Bangers", "Lilita One",
]);
const CUTE_RE = /(Bubble|Candy|Comic|Baloo|Fredoka|Chewy|Gummy|Kids|Cute|Puff|Pop\b|Toy|Cookie|Sweet|Happy|Round|Maru)/;
const BOLD_RE = /(Black|Heavy|Ultra|Fat|Poster|Gothic One|Mono One)/;
const CINEMA_RE = /(Condensed|Compressed|Narrow|Cinzel|Stencil|Bungee)/;
const TRAD_RE =
  /(Fraktur|Gotisch|Blackletter|Uncial|Medieval|IM Fell|Almendra|Tiro|Pirata|Jacquard|Texturina|Cinzel|Marcellus|Rye|Sancreek|Kurale|Yatra|Eczar|Rozha|Martel|Kalam|Amita|Sura|Laila|Old Standard|Cormorant|Spectral|Vollkorn|Alegreya|Grenze|Macondo|Metamorphous|Berkshire|Ewert|Smokum)/;

function kindOf(m: Meta): string {
  if (m.category === "Sans Serif") return "s";
  if (m.category === "Serif") return "r";
  if (m.category === "Display") return "d";
  if (m.category === "Handwriting") return "h";
  return "m";
}

function weightsOf(m: Meta): { spec: string; italic: boolean } {
  const italic = Object.keys(m.fonts).some((k) => k.endsWith("i"));
  const wght = m.axes.find((a) => a.tag === "wght");
  if (wght) return { spec: `${wght.min}..${wght.max}`, italic };
  const ws = [...new Set(Object.keys(m.fonts).map((k) => Number.parseInt(k, 10)))].sort((a, b) => a - b);
  return { spec: ws.join(";"), italic };
}

function maxWeight(spec: string) {
  return Math.max(...spec.split(/;|\.\./).map(Number));
}

async function main() {
  const res = await fetch("https://fonts.google.com/metadata/fonts");
  const data = (await res.json()) as { familyMetadataList: Meta[] };
  const all = data.familyMetadataList
    .filter((m) => !m.classifications.includes("Symbols"))
    .filter((m) => !m.subsets.includes("emoji"))
    .sort((a, b) => a.popularity - b.popularity);

  // Some popular Latin fonts (e.g. Poppins, Hind) list an Indic primary script but ship full Latin too.
  const SCRIPT_NAME_RE =
    /(Telugu|Tamil|Devanagari|Kannada|Malayalam|Bengali|Gujarati|Gurmukhi|Oriya|Odia|Arabic|Urdu|Naskh|Kufi|Nastaliq|Sinhala|Hebrew|Thai|Japanese|Korean|\bJP\b|\bKR\b|\bSC\b|\bTC\b|\bHK\b|Ol Chiki|Meetei)/;
  const CJK = new Set(["Jpan", "Kore", "Hans", "Hant", "Hira"]);
  const latinPrimary = (m: Meta) =>
    m.primaryScript === "" || m.primaryScript === "Latn" || (!CJK.has(m.primaryScript) && !SCRIPT_NAME_RE.test(m.family));
  const latinPick = new Set(all.filter((m) => latinPrimary(m) && m.subsets.includes("latin")).slice(0, LATIN_LIMIT));
  const chosen = all.filter((m) => latinPick.has(m) || m.subsets.some((s) => NON_LATIN.has(s as never)));

  const rows: string[] = [];
  const counts: Record<string, number> = {};
  chosen.forEach((m, rank) => {
    const kind = kindOf(m);
    const { spec, italic } = weightsOf(m);
    let scripts = m.subsets.filter((s) => (SCRIPT_SUBSETS as readonly string[]).includes(s));
    if (!latinPrimary(m)) scripts = scripts.filter((s) => NON_LATIN.has(s as never));
    if (!latinPick.has(m)) scripts = scripts.filter((s) => NON_LATIN.has(s as never));
    if (scripts.length === 0) return;

    const display = m.classifications.includes("Display") || kind === "d";
    const tags = new Set<string>();
    if (kind === "h" || m.classifications.includes("Handwriting")) tags.add("handwritten");
    if (kind === "s" || kind === "r") tags.add("serifsans");
    if (FORMAL.has(m.family) || (kind === "r" && !display) || (kind === "s" && rank < 120 && !display)) tags.add("formal");
    if ((kind === "s" || kind === "r") && !display && rank < 300) tags.add("common");
    if (BOLD.has(m.family) || BOLD_RE.test(m.family) || (kind === "d" && m.stroke !== null) || (kind === "s" && maxWeight(spec) >= 900 && rank < 150))
      tags.add("bold");
    if (kind === "d" && m.stroke === null) tags.add("stylish");
    if (CINEMATIC.has(m.family) || (CINEMA_RE.test(m.family) && kind !== "h")) tags.add("cinematic");
    if (MODERN.has(m.family) || kind === "m" || (kind === "s" && m.axes.some((a) => a.tag === "wght") && m.dateAdded >= "2018")) tags.add("modern");
    if (CUTE.has(m.family) || CUTE_RE.test(m.family)) tags.add("cute");
    if (!latinPrimary(m) || TRAD_RE.test(m.family)) tags.add("traditional");
    if (tags.size === 0) tags.add("stylish");

    for (const s of scripts) counts[s] = (counts[s] ?? 0) + 1;
    rows.push(JSON.stringify([m.family, kind, spec, italic ? 1 : 0, scripts.join(" "), [...tags].join(" ")]));
  });

  const out = `/* eslint-disable */
// GENERATED by scripts/generate-font-catalog.ts from Google Fonts metadata — do not edit by hand.
// Rows are sorted by Google Fonts popularity (most popular first).
// [family, kind (s=sans r=serif d=display h=handwriting m=mono), weights ("min..max" variable or "400;700"), italic, scripts, categories]
export type FontRow = [string, string, string, 0 | 1, string, string];
export const FONT_ROWS: FontRow[] = [
${rows.join(",\n")},
];
`;
  writeFileSync(new URL("../src/lib/fonts/catalog.generated.ts", import.meta.url), out);
  console.log("fonts:", rows.length, counts);
}

void main();
