// Mirror of content/src/schema.ts and content/src/categories.ts.

export const CATEGORIES = [
  { id: "histoire", label: "Histoire", short: "Histoire", glyph: "🏛️" },
  { id: "geographie", label: "Géographie", short: "Géographie", glyph: "🌍" },
  { id: "sciences", label: "Sciences & techniques", short: "Sciences", glyph: "🔬" },
  { id: "nature", label: "Nature & animaux", short: "Nature", glyph: "🌿" },
  { id: "arts-litterature", label: "Arts & littérature", short: "Arts & lettres", glyph: "🎨" },
  { id: "musique", label: "Musique", short: "Musique", glyph: "🎵" },
  { id: "cinema-tv", label: "Cinéma & télévision", short: "Cinéma & télé", glyph: "🎬" },
  { id: "sport", label: "Sport & jeux", short: "Sport & jeux", glyph: "⚽" },
  { id: "langue", label: "Langue & expressions", short: "Langue", glyph: "💬" },
  { id: "mythologie", label: "Mythes & religions", short: "Mythes", glyph: "⚡" },
  { id: "gastronomie", label: "Cuisine & vie quotidienne", short: "Cuisine & quotidien", glyph: "🍳" },
  { id: "societe", label: "Société & économie", short: "Société", glyph: "⚖️" },
] as const;

export type CategoryId = (typeof CATEGORIES)[number]["id"];
export const CATEGORY_IDS = CATEGORIES.map((c) => c.id);

export const category = (id: string) => CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[0];
export const isCategoryId = (id: unknown): id is CategoryId => CATEGORIES.some((c) => c.id === id);

export type Difficulty = 1 | 2 | 3;
export const DIFFICULTIES: Difficulty[] = [1, 2, 3];
export const DIFFICULTY_LABELS: Record<Difficulty, string> = { 1: "Facile", 2: "Moyen", 3: "Corsé" };

export type Question = {
  id: string;
  category: CategoryId;
  difficulty: Difficulty;
  question: string;
  answer: string;
  accept: string[];
  /** Three wrong answers; the first is the most tempting (kept in Duo). */
  choices: string[];
  explanation: string;
  wikipedia: string;
};

export type Pack = { version: string; questions: Question[] };
