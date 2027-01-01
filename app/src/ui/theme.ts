import { useColorScheme } from "react-native";
import type { AnswerMode } from "../domain/session";
import type { CategoryId } from "../pack/types";

const light = {
  background: "#F6F3EC",
  surface: "#FFFFFF",
  sunken: "#EFEADF",
  text: "#1C1A17",
  muted: "#6B655B",
  faint: "#A39C90",
  border: "#E4DDD0",
  accent: "#1F6F5C",
  accentPressed: "#185848",
  onAccent: "#FFFFFF",
  accentSoft: "#DDEDE7",
  success: "#23794A",
  successSoft: "#DFF1E6",
  danger: "#B23B2A",
  dangerSoft: "#F8E2DD",
  retry: "#A86400",
  retrySoft: "#FAE9CD",
  cash: "#A86400",
  carre: "#1F6F5C",
  duo: "#4A5BB5",
  shadow: "#3B2F1E",
};

const dark: typeof light = {
  background: "#11100E",
  surface: "#1B1917",
  sunken: "#25221F",
  text: "#F2EEE7",
  muted: "#A8A196",
  faint: "#6F695F",
  border: "#322E29",
  accent: "#5FB59D",
  accentPressed: "#4E9F89",
  onAccent: "#0B1412",
  accentSoft: "#1B2E29",
  success: "#74C795",
  successSoft: "#1A2C22",
  danger: "#EC8B77",
  dangerSoft: "#37201B",
  retry: "#F0B45C",
  retrySoft: "#38290F",
  cash: "#F0B45C",
  carre: "#5FB59D",
  duo: "#9AA8F0",
  shadow: "#000000",
};

export type Theme = typeof light & { dark: boolean };

export function useTheme(): Theme {
  return useColorScheme() === "dark" ? { ...dark, dark: true } : { ...light, dark: false };
}

// One hue per theme: text colour on a soft tint of the same hue.
const CATEGORY_HUES: Record<CategoryId, { light: string; dark: string }> = {
  histoire: { light: "#8A5527", dark: "#E0A877" },
  geographie: { light: "#1E7A6A", dark: "#7CCBB5" },
  sciences: { light: "#3556A0", dark: "#9DB4EA" },
  nature: { light: "#4B7424", dark: "#A9D27F" },
  "arts-litterature": { light: "#8C3569", dark: "#E39CC6" },
  musique: { light: "#6B3FA0", dark: "#C3A6EC" },
  "cinema-tv": { light: "#AD4126", dark: "#F0A08A" },
  sport: { light: "#946000", dark: "#EBC173" },
  langue: { light: "#22748A", dark: "#86CDE0" },
  mythologie: { light: "#7A5A12", dark: "#E6C77A" },
  gastronomie: { light: "#A33A4C", dark: "#F09AAA" },
  societe: { light: "#594F72", dark: "#BDB2DD" },
};

export function categoryColors(id: CategoryId, t: Theme): { fg: string; bg: string } {
  const hue = CATEGORY_HUES[id] ?? CATEGORY_HUES.societe;
  const fg = t.dark ? hue.dark : hue.light;
  // 8-digit hex: the same hue at low opacity.
  return { fg, bg: `${fg}${t.dark ? "26" : "17"}` };
}

export const modeColor = (mode: AnswerMode, t: Theme) => (mode === "cash" ? t.cash : mode === "carre" ? t.carre : mode === "duo" ? t.duo : t.muted);

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };
export const radius = { sm: 10, md: 14, lg: 20, pill: 999 };

/** Soft elevation, readable in both themes. */
export const shadow = (t: Theme) => ({
  shadowColor: t.shadow,
  shadowOpacity: t.dark ? 0.35 : 0.07,
  shadowRadius: 12,
  shadowOffset: { width: 0, height: 4 },
  elevation: 2,
});
