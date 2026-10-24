/**
 * Character pool for the background animation: single letters from every
 * script the app supports. Each script names the font that renders it; the
 * root route loads those fonts subset to exactly these characters.
 */
export interface ScriptGlyphs {
  script: string;
  chars: string[];
  /** CSS font-family (first entry is the Google Font). */
  family: string;
  /** Google Fonts family name for loading; omit when already loaded globally. */
  googleFamily?: string;
  italic?: boolean;
  indian: boolean;
}

const g = (s: string) => s.split(" ");

export const SCRIPT_GLYPHS: ScriptGlyphs[] = [
  // Indian scripts (shown more often)
  { script: "Telugu", chars: g("అ ఆ ఇ ఈ ఉ క గ మ ర శ"), family: '"Noto Sans Telugu"', indian: true },
  { script: "Devanagari", chars: g("अ आ इ ई क ग म र श ॐ"), family: '"Noto Sans Devanagari"', indian: true },
  { script: "Tamil", chars: g("அ ஆ இ ஈ க ம ழ ந"), family: '"Noto Sans Tamil"', indian: true },
  { script: "Kannada", chars: g("ಅ ಆ ಇ ಈ ಕ ಗ ಮ ರ"), family: '"Noto Sans Kannada"', googleFamily: "Noto Sans Kannada", indian: true },
  { script: "Malayalam", chars: g("അ ആ ഇ ഈ ക മ ഴ ര"), family: '"Noto Sans Malayalam"', googleFamily: "Noto Sans Malayalam", indian: true },
  { script: "Bengali", chars: g("অ আ ই ঈ ক গ ম ৰ"), family: '"Noto Sans Bengali"', googleFamily: "Noto Sans Bengali", indian: true },
  { script: "Gujarati", chars: g("અ આ ઇ ઈ ક ગ મ ર"), family: '"Noto Sans Gujarati"', googleFamily: "Noto Sans Gujarati", indian: true },
  { script: "Gurmukhi", chars: g("ਅ ਆ ਇ ਈ ਕ ਗ ਮ ਰ"), family: '"Noto Sans Gurmukhi"', googleFamily: "Noto Sans Gurmukhi", indian: true },
  { script: "Odia", chars: g("ଅ ଆ ଇ ଈ କ ଗ ମ ର"), family: '"Noto Sans Oriya"', googleFamily: "Noto Sans Oriya", indian: true },
  { script: "Urdu", chars: g("ا ب ت ج د س ع ن ے"), family: '"Noto Naskh Arabic"', googleFamily: "Noto Naskh Arabic", indian: true },
  { script: "Ol Chiki", chars: g("ᱚ ᱛ ᱜ ᱝ ᱞ"), family: '"Noto Sans Ol Chiki"', googleFamily: "Noto Sans Ol Chiki", indian: true },
  { script: "Meetei Mayek", chars: g("ꯀ ꯁ ꯂ ꯃ ꯄ"), family: '"Noto Sans Meetei Mayek"', googleFamily: "Noto Sans Meetei Mayek", indian: true },

  // International scripts
  { script: "Latin", chars: g("A B C D É Ñ Ç Ü Ø Ư"), family: '"Instrument Serif"', italic: true, indian: false },
  { script: "Arabic", chars: g("ا ب ت ح ش ف ق ي"), family: '"Noto Naskh Arabic"', indian: false },
  { script: "Greek", chars: g("Α Β Γ Δ Λ Σ Ω λ"), family: '"Noto Serif"', googleFamily: "Noto Serif", indian: false },
  { script: "Cyrillic", chars: g("А Б В Г Д Ж Я Ф"), family: '"Noto Serif"', indian: false },
  { script: "Hebrew", chars: g("א ב ג ד ש"), family: '"Noto Serif Hebrew"', googleFamily: "Noto Serif Hebrew", indian: false },
  { script: "Thai", chars: g("ก ข ค ง ม"), family: '"Noto Sans Thai"', googleFamily: "Noto Sans Thai", indian: false },
  { script: "Sinhala", chars: g("අ ආ ඉ ක ම"), family: '"Noto Sans Sinhala"', googleFamily: "Noto Sans Sinhala", indian: false },
  { script: "Japanese", chars: g("あ い う ア カ サ"), family: '"Noto Sans JP"', googleFamily: "Noto Sans JP", indian: false },
  { script: "Korean", chars: g("가 나 다 한 글"), family: '"Noto Sans KR"', googleFamily: "Noto Sans KR", indian: false },
  { script: "Chinese", chars: g("你 好 学 字 语 文"), family: '"Noto Sans SC"', googleFamily: "Noto Sans SC", indian: false },
];

/** Google Fonts URL for the extra script fonts, subset to the pool's characters. */
export function glyphFontsUrl(): string {
  const families = Array.from(
    new Set(SCRIPT_GLYPHS.flatMap((s) => (s.googleFamily ? [s.googleFamily] : []))),
  );
  const text = Array.from(new Set(SCRIPT_GLYPHS.flatMap((s) => s.chars))).join("");
  const fam = families.map((f) => `family=${f.replace(/ /g, "+")}:wght@500`).join("&");
  return `https://fonts.googleapis.com/css2?${fam}&text=${encodeURIComponent(text)}&display=swap`;
}
