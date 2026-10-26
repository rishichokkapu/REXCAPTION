/**
 * Writing scripts used by the caption font library. Ids match Google Fonts
 * subset names so the generated catalog can be filtered directly.
 */
export type ScriptId =
  | "latin"
  | "latin-ext"
  | "vietnamese"
  | "devanagari"
  | "telugu"
  | "tamil"
  | "kannada"
  | "malayalam"
  | "bengali"
  | "gujarati"
  | "gurmukhi"
  | "oriya"
  | "arabic"
  | "ol-chiki"
  | "meetei-mayek"
  | "sinhala"
  | "cyrillic"
  | "greek"
  | "hebrew"
  | "thai"
  | "japanese"
  | "korean"
  | "chinese-simplified";

export interface ScriptInfo {
  label: string;
  /** Short text rendered in font cards to prove the font draws this script. */
  sample: string;
}

export const SCRIPTS: Record<ScriptId, ScriptInfo> = {
  latin: { label: "Latin (English)", sample: "Caption style Aa" },
  "latin-ext": { label: "Latin extended", sample: "Zażółć Ğüşç" },
  vietnamese: { label: "Vietnamese", sample: "Phụ đề Tiếng Việt" },
  devanagari: { label: "Devanagari", sample: "नमस्ते दोस्तों" },
  telugu: { label: "Telugu", sample: "తెలుగు అక్షరాలు" },
  tamil: { label: "Tamil", sample: "தமிழ் எழுத்து" },
  kannada: { label: "Kannada", sample: "ಕನ್ನಡ ಅಕ್ಷರ" },
  malayalam: { label: "Malayalam", sample: "മലയാളം അക്ഷരം" },
  bengali: { label: "Bengali–Assamese", sample: "বাংলা অক্ষর" },
  gujarati: { label: "Gujarati", sample: "ગુજરાતી અક્ષર" },
  gurmukhi: { label: "Gurmukhi", sample: "ਪੰਜਾਬੀ ਅੱਖਰ" },
  oriya: { label: "Odia", sample: "ଓଡ଼ିଆ ଅକ୍ଷର" },
  arabic: { label: "Arabic script", sample: "اردو العربية" },
  "ol-chiki": { label: "Ol Chiki", sample: "ᱥᱟᱱᱛᱟᱲᱤ" },
  "meetei-mayek": { label: "Meetei Mayek", sample: "ꯃꯤꯇꯩ ꯃꯌꯦꯛ" },
  sinhala: { label: "Sinhala", sample: "සිංහල අකුරු" },
  cyrillic: { label: "Cyrillic", sample: "Русский текст" },
  greek: { label: "Greek", sample: "Ελληνικά γράμματα" },
  hebrew: { label: "Hebrew", sample: "עברית כתוביות" },
  thai: { label: "Thai", sample: "ภาษาไทย" },
  japanese: { label: "Japanese", sample: "日本語の字幕" },
  korean: { label: "Korean", sample: "한국어 자막" },
  "chinese-simplified": { label: "Chinese", sample: "中文字幕" },
};

const LANGUAGE_SCRIPT: Record<string, ScriptId> = {
  te: "telugu",
  hi: "devanagari",
  mr: "devanagari",
  sa: "devanagari",
  ne: "devanagari",
  kok: "devanagari",
  mai: "devanagari",
  doi: "devanagari",
  brx: "devanagari",
  ta: "tamil",
  kn: "kannada",
  ml: "malayalam",
  bn: "bengali",
  as: "bengali",
  gu: "gujarati",
  pa: "gurmukhi",
  or: "oriya",
  ur: "arabic",
  sd: "arabic",
  ks: "arabic",
  ar: "arabic",
  fa: "arabic",
  mni: "meetei-mayek",
  sat: "ol-chiki",
  si: "sinhala",
  ru: "cyrillic",
  uk: "cyrillic",
  el: "greek",
  he: "hebrew",
  th: "thai",
  ja: "japanese",
  ko: "korean",
  zh: "chinese-simplified",
  vi: "vietnamese",
  tr: "latin-ext",
  pl: "latin-ext",
  cs: "latin-ext",
  hu: "latin-ext",
  ro: "latin-ext",
};

/** The script a language is written in (Latin when not listed). */
export function scriptForLanguage(code: string): ScriptId {
  return LANGUAGE_SCRIPT[code] ?? "latin";
}

/** Languages whose captions read best in a specific font style, shown first. */
export const PREFERRED_FONT_PATTERN: Record<string, RegExp> = {
  ur: /Nastaliq|Gulzar/,
  ks: /Nastaliq|Gulzar/,
};
