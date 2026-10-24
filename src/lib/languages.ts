/**
 * Language catalogue. Indian languages are listed first by product priority.
 * When a real AI provider is connected, filter this list with the provider's
 * supported-language codes (see src/lib/services/caption-service.ts).
 */
export type LanguageGroup = "indian" | "global";

export interface Language {
  code: string; // BCP-47
  name: string;
  native: string;
  group: LanguageGroup;
  /** Shown first in the Indian group. */
  priority?: boolean;
}

export const LANGUAGES: Language[] = [
  // Priority Indian languages
  { code: "te", name: "Telugu", native: "తెలుగు", group: "indian", priority: true },
  { code: "hi", name: "Hindi", native: "हिन्दी", group: "indian", priority: true },
  { code: "ta", name: "Tamil", native: "தமிழ்", group: "indian", priority: true },
  { code: "kn", name: "Kannada", native: "ಕನ್ನಡ", group: "indian", priority: true },
  { code: "ml", name: "Malayalam", native: "മലയാളം", group: "indian", priority: true },
  { code: "bn", name: "Bengali", native: "বাংলা", group: "indian", priority: true },
  { code: "mr", name: "Marathi", native: "मराठी", group: "indian", priority: true },
  { code: "gu", name: "Gujarati", native: "ગુજરાતી", group: "indian", priority: true },
  { code: "pa", name: "Punjabi", native: "ਪੰਜਾਬੀ", group: "indian", priority: true },
  { code: "ur", name: "Urdu", native: "اردو", group: "indian", priority: true },
  { code: "or", name: "Odia", native: "ଓଡ଼ିଆ", group: "indian", priority: true },
  { code: "as", name: "Assamese", native: "অসমীয়া", group: "indian", priority: true },
  // Additional Indian languages
  { code: "sa", name: "Sanskrit", native: "संस्कृतम्", group: "indian" },
  { code: "ne", name: "Nepali", native: "नेपाली", group: "indian" },
  { code: "sd", name: "Sindhi", native: "سنڌي", group: "indian" },
  { code: "kok", name: "Konkani", native: "कोंकणी", group: "indian" },
  { code: "mai", name: "Maithili", native: "मैथिली", group: "indian" },
  { code: "doi", name: "Dogri", native: "डोगरी", group: "indian" },
  { code: "ks", name: "Kashmiri", native: "کٲشُر", group: "indian" },
  { code: "mni", name: "Manipuri", native: "ꯃꯤꯇꯩꯂꯣꯟ", group: "indian" },
  { code: "brx", name: "Bodo", native: "बड़ो", group: "indian" },
  { code: "sat", name: "Santali", native: "ᱥᱟᱱᱛᱟᱲᱤ", group: "indian" },

  // Global languages
  { code: "en", name: "English", native: "English", group: "global", priority: true },
  { code: "es", name: "Spanish", native: "Español", group: "global", priority: true },
  { code: "fr", name: "French", native: "Français", group: "global", priority: true },
  { code: "ar", name: "Arabic", native: "العربية", group: "global", priority: true },
  { code: "de", name: "German", native: "Deutsch", group: "global", priority: true },
  { code: "zh", name: "Chinese", native: "中文", group: "global", priority: true },
  { code: "ja", name: "Japanese", native: "日本語", group: "global", priority: true },
  { code: "ko", name: "Korean", native: "한국어", group: "global", priority: true },
  { code: "pt", name: "Portuguese", native: "Português", group: "global" },
  { code: "ru", name: "Russian", native: "Русский", group: "global" },
  { code: "it", name: "Italian", native: "Italiano", group: "global" },
  { code: "nl", name: "Dutch", native: "Nederlands", group: "global" },
  { code: "tr", name: "Turkish", native: "Türkçe", group: "global" },
  { code: "pl", name: "Polish", native: "Polski", group: "global" },
  { code: "uk", name: "Ukrainian", native: "Українська", group: "global" },
  { code: "fa", name: "Persian", native: "فارسی", group: "global" },
  { code: "he", name: "Hebrew", native: "עברית", group: "global" },
  { code: "id", name: "Indonesian", native: "Bahasa Indonesia", group: "global" },
  { code: "ms", name: "Malay", native: "Bahasa Melayu", group: "global" },
  { code: "th", name: "Thai", native: "ไทย", group: "global" },
  { code: "vi", name: "Vietnamese", native: "Tiếng Việt", group: "global" },
  { code: "fil", name: "Filipino", native: "Filipino", group: "global" },
  { code: "si", name: "Sinhala", native: "සිංහල", group: "global" },
  { code: "sw", name: "Swahili", native: "Kiswahili", group: "global" },
  { code: "el", name: "Greek", native: "Ελληνικά", group: "global" },
  { code: "sv", name: "Swedish", native: "Svenska", group: "global" },
  { code: "no", name: "Norwegian", native: "Norsk", group: "global" },
  { code: "da", name: "Danish", native: "Dansk", group: "global" },
  { code: "fi", name: "Finnish", native: "Suomi", group: "global" },
  { code: "cs", name: "Czech", native: "Čeština", group: "global" },
  { code: "hu", name: "Hungarian", native: "Magyar", group: "global" },
  { code: "ro", name: "Romanian", native: "Română", group: "global" },
];

export const INDIAN_LANGUAGES = LANGUAGES.filter((l) => l.group === "indian");
export const GLOBAL_LANGUAGES = LANGUAGES.filter((l) => l.group === "global");
export const PRIORITY_INDIAN = INDIAN_LANGUAGES.filter((l) => l.priority);

export function getLanguage(code: string): Language | undefined {
  return LANGUAGES.find((l) => l.code === code);
}
