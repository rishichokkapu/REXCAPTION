/**
 * Static sample content used for UI previews only.
 * Nothing here is produced by AI — replace with real service output later.
 */
import type { Cue } from "./subtitles";

export const SAMPLE_CUES: Cue[] = [
  { id: 1, start: 0, end: 2800, text: "Welcome back to the channel, everyone.", speaker: "Priya" },
  { id: 2, start: 2800, end: 6100, text: "Today we're cooking a classic Hyderabadi biryani.", speaker: "Priya" },
  { id: 3, start: 6100, end: 9400, text: "The secret is in slow cooking the rice and spices.", speaker: "Arjun" },
  { id: 4, start: 9400, end: 12600, text: "Let's start with the marinade for the chicken.", speaker: "Priya" },
  { id: 5, start: 12600, end: 15800, text: "Don't forget to subscribe for more recipes!", speaker: "Priya" },
];

/** Hand-written sample translations, index-aligned with SAMPLE_CUES. */
export const SAMPLE_TRANSLATIONS: Record<string, string[]> = {
  hi: [
    "चैनल पर फिर से स्वागत है, सभी को।",
    "आज हम एक क्लासिक हैदराबादी बिरयानी बना रहे हैं।",
    "राज़ है चावल और मसालों को धीमी आँच पर पकाने में।",
    "चलिए चिकन के मैरिनेड से शुरू करते हैं।",
    "और रेसिपी के लिए सब्सक्राइब करना न भूलें!",
  ],
  te: [
    "అందరికీ మళ్ళీ మా ఛానల్‌కి స్వాగతం.",
    "ఈరోజు మనం క్లాసిక్ హైదరాబాదీ బిర్యానీ వండుతున్నాం.",
    "రహస్యం అన్నం, మసాలాలను నెమ్మదిగా వండటంలో ఉంది.",
    "చికెన్ మారినేడ్‌తో మొదలుపెడదాం.",
    "మరిన్ని రెసిపీల కోసం సబ్‌స్క్రైబ్ చేయడం మర్చిపోకండి!",
  ],
  ta: [
    "அனைவருக்கும் மீண்டும் சேனலுக்கு வரவேற்கிறோம்.",
    "இன்று நாம் ஒரு கிளாசிக் ஹைதராபாதி பிரியாணி சமைக்கிறோம்.",
    "ரகசியம் அரிசியையும் மசாலாவையும் மெதுவாக சமைப்பதில் உள்ளது.",
    "சிக்கன் மேரினேட்டுடன் தொடங்குவோம்.",
    "மேலும் சமையல் குறிப்புகளுக்கு சப்ஸ்கிரைப் செய்ய மறக்காதீர்கள்!",
  ],
  es: [
    "Bienvenidos de nuevo al canal a todos.",
    "Hoy cocinamos un clásico biryani de Hyderabad.",
    "El secreto está en cocinar lento el arroz y las especias.",
    "Empecemos con la marinada del pollo.",
    "¡No olvides suscribirte para más recetas!",
  ],
};

export const SAMPLE_PARAGRAPH =
  "Welcome back to the channel, everyone. Today we're cooking a classic Hyderabadi biryani. The secret is in slow cooking the rice and spices, so the flavours blend gently. Let's start with the marinade for the chicken — yoghurt, ginger-garlic paste, and a generous pinch of saffron. Don't forget to subscribe for more recipes!";

export const SAMPLE_TEXT_CAPTIONS = [
  "Slow-cooked perfection, one grain at a time. 🍚✨",
  "Hyderabad on a plate — saffron, spice, and patience.",
  "This biryani took 3 hours. Worth every minute.",
];

export type ProjectStatus = "draft" | "captioned" | "translated" | "exported";

export interface SampleProject {
  id: string;
  title: string;
  type: "video" | "audio" | "text";
  language: string;
  targets: string[];
  durationMs: number;
  status: ProjectStatus;
  updated: string; // ISO date
  saved: boolean;
}

export const SAMPLE_PROJECTS: SampleProject[] = [
  { id: "p1", title: "Hyderabadi Biryani Recipe", type: "video", language: "en", targets: ["hi", "te"], durationMs: 612_000, status: "exported", updated: "2026-10-22", saved: true },
  { id: "p2", title: "Podcast Ep. 14 — Startups in Bengaluru", type: "audio", language: "kn", targets: ["en"], durationMs: 2_460_000, status: "translated", updated: "2026-10-20", saved: true },
  { id: "p3", title: "Travel Vlog: Munnar Hills", type: "video", language: "ml", targets: ["en", "ta"], durationMs: 438_000, status: "captioned", updated: "2026-10-18", saved: false },
  { id: "p4", title: "Product Launch Reel", type: "video", language: "hi", targets: [], durationMs: 58_000, status: "draft", updated: "2026-10-15", saved: false },
  { id: "p5", title: "Lecture: Indian Classical Music", type: "audio", language: "bn", targets: ["en", "hi", "mr"], durationMs: 3_120_000, status: "translated", updated: "2026-10-10", saved: true },
  { id: "p6", title: "Instagram Captions — Diwali Sale", type: "text", language: "en", targets: ["gu", "pa"], durationMs: 0, status: "captioned", updated: "2026-10-06", saved: true },
];
