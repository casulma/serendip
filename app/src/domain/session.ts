// Composing and scoring a game.

export const SESSION_SIZES = [5, 10, 15, 20] as const;
export const DEFAULT_SESSION_SIZE = 10;
/** Share of a game given to questions to review. */
export const RETRY_SHARE = 0.3;

/**
 * How a question was answered, as in TV quiz shows: "cash" is typed with no
 * help, "carre" picks among four choices, "duo" among two. "pass" gives up.
 */
export type AnswerMode = "cash" | "carre" | "duo" | "pass";
export const MODE_POINTS: Record<AnswerMode, number> = { cash: 3, carre: 2, duo: 1, pass: 0 };
export const MAX_POINTS = MODE_POINTS.cash;

export const points = (mode: AnswerMode, correct: boolean) => (correct ? MODE_POINTS[mode] : 0);

/** Only an answer typed with no help shows the question is known. */
export const isMastered = (mode: AnswerMode, correct: boolean) => correct && mode === "cash";

export type Candidate = { id: string; category: string };

export function shuffle<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

/** One item per category in turn, categories in random order, until n items. */
export function roundRobin<T extends Candidate>(items: T[], n: number, random: () => number = Math.random): T[] {
  const byCategory = new Map<string, T[]>();
  for (const it of shuffle(items, random)) byCategory.set(it.category, [...(byCategory.get(it.category) ?? []), it]);
  const queues = shuffle([...byCategory.values()], random);
  const out: T[] = [];
  for (let round = 0; out.length < n; round++) {
    let took = false;
    for (const q of queues) {
      if (round < q.length && out.length < n) {
        out.push(q[round]!);
        took = true;
      }
    }
    if (!took) break;
  }
  return out;
}

/**
 * The ids of a game: up to 30 % of questions to review, then fresh ones, then
 * (when fresh ones run out) questions already known, oldest first.
 */
export function composeGame(
  { retries, fresh, replay }: { retries: Candidate[]; fresh: Candidate[]; replay: Candidate[] },
  size: number,
  random: () => number = Math.random,
): string[] {
  const retryCount = Math.min(retries.length, Math.ceil(size * RETRY_SHARE));
  const picked = roundRobin(retries, retryCount, random);
  picked.push(...roundRobin(fresh, size - picked.length, random));
  if (picked.length < size) picked.push(...replay.slice(0, size - picked.length));
  return shuffle(picked, random).map((c) => c.id);
}

/** The four choices of a question in display order, and the two kept in Duo. */
export function layoutChoices(answer: string, wrong: readonly string[], random: () => number = Math.random) {
  const carre = shuffle([answer, ...wrong.slice(0, 3)], random);
  const duo = carre.filter((c) => c === answer || c === wrong[0]);
  return { carre, duo };
}

/** Consecutive days played, ending today or yesterday. `days` are "YYYY-MM-DD" keys. */
export function streak(days: readonly string[], today: string, previousDay: (day: string) => string): number {
  const played = new Set(days);
  let day = played.has(today) ? today : previousDay(today);
  let n = 0;
  while (played.has(day)) {
    n++;
    day = previousDay(day);
  }
  return n;
}
