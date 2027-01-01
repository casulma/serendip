// The 12 themes of the question bank.
export const CATEGORIES = [
  { id: "histoire", label: "Histoire" },
  { id: "geographie", label: "Géographie" },
  { id: "sciences", label: "Sciences & techniques" },
  { id: "nature", label: "Nature & animaux" },
  { id: "arts-litterature", label: "Arts & littérature" },
  { id: "musique", label: "Musique" },
  { id: "cinema-tv", label: "Cinéma & télévision" },
  { id: "sport", label: "Sport & jeux" },
  { id: "langue", label: "Langue & expressions" },
  { id: "mythologie", label: "Mythes & religions" },
  { id: "gastronomie", label: "Cuisine & vie quotidienne" },
  { id: "societe", label: "Société & économie" },
] as const;

export type CategoryId = (typeof CATEGORIES)[number]["id"];
export const CATEGORY_IDS = CATEGORIES.map((c) => c.id) as [CategoryId, ...CategoryId[]];
