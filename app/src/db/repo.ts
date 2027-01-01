import type { SQLiteDatabase } from "expo-sqlite";
import { addDays, dayKey } from "../domain/dates";
import { composeGame, DEFAULT_SESSION_SIZE, isMastered, MODE_POINTS, points, shuffle, streak, type AnswerMode, type Candidate } from "../domain/session";
import { CATEGORY_IDS, DIFFICULTIES, type CategoryId, type Difficulty, type Question } from "../pack/types";
import { inTransaction } from "./schema";

// ---------------------------------------------------------------- settings

/** "choice": the player picks Cash, Carré or Duo for each question. */
export type StartMode = "choice" | "cash" | "carre";

export type Settings = {
  /** Themes drawn in a quick game. */
  categories: CategoryId[];
  difficulties: Difficulty[];
  sessionSize: number;
  startMode: StartMode;
};

export const DEFAULT_SETTINGS: Settings = {
  categories: [...CATEGORY_IDS],
  difficulties: [...DIFFICULTIES],
  sessionSize: DEFAULT_SESSION_SIZE,
  startMode: "choice",
};

export async function getSettings(db: SQLiteDatabase): Promise<Settings> {
  const row = await db.getFirstAsync<{ value: string }>("SELECT value FROM settings WHERE key = 'settings'");
  if (!row) return DEFAULT_SETTINGS;
  const saved = JSON.parse(row.value) as Partial<Settings>;
  const s = { ...DEFAULT_SETTINGS, ...saved };
  // Guard against values saved by an earlier version of the app.
  const categories = s.categories.filter((c) => CATEGORY_IDS.includes(c));
  const difficulties = s.difficulties.filter((d) => DIFFICULTIES.includes(d));
  return {
    ...s,
    categories: categories.length ? categories : DEFAULT_SETTINGS.categories,
    difficulties: difficulties.length ? difficulties : DEFAULT_SETTINGS.difficulties,
  };
}

export async function saveSettings(db: SQLiteDatabase, s: Settings): Promise<void> {
  await db.runAsync("INSERT OR REPLACE INTO settings (key, value) VALUES ('settings', ?)", JSON.stringify(s));
}

// ---------------------------------------------------------------- games

/** A question in a game, flagged when it comes back for review. */
export type GameQuestion = Question & { retry: boolean };

export type GameKind = "rapide" | "theme" | "revision";
export type GameSpec = { kind: "rapide" } | { kind: "theme"; category: CategoryId } | { kind: "revision" };

const placeholders = (n: number) => Array.from({ length: n }, () => "?").join(", ");

function filterSql(categories: readonly CategoryId[], difficulties: readonly Difficulty[]) {
  return {
    sql: `q.category IN (${placeholders(categories.length)}) AND q.difficulty IN (${placeholders(difficulties.length)})`,
    params: [...categories, ...difficulties],
  };
}

async function load(db: SQLiteDatabase, ids: string[]): Promise<GameQuestion[]> {
  if (ids.length === 0) return [];
  const rows = await db.getAllAsync<{ id: string; data: string; retry: number | null }>(
    `SELECT q.id, q.data, p.retry FROM questions q LEFT JOIN progress p ON p.question_id = q.id WHERE q.id IN (${placeholders(ids.length)})`,
    ...ids,
  );
  const byId = new Map(rows.map((r) => [r.id, { ...(JSON.parse(r.data) as Question), retry: r.retry === 1 }]));
  return ids.map((id) => byId.get(id)).filter((q): q is GameQuestion => q !== undefined);
}

/**
 * The questions of a game.
 * - rapide: the themes enabled in the settings;
 * - theme: one theme;
 * - revision: only questions to review, whatever the day they were missed.
 * Outside revision, questions to review (from a previous day) come back mixed
 * with never-seen ones.
 */
export async function drawGame(db: SQLiteDatabase, spec: GameSpec, now = new Date(), random: () => number = Math.random): Promise<GameQuestion[]> {
  const s = await getSettings(db);
  if (spec.kind === "revision") {
    const rows = await db.getAllAsync<{ id: string }>(
      "SELECT p.question_id AS id FROM progress p JOIN questions q ON q.id = p.question_id WHERE p.retry = 1 ORDER BY p.last_at",
    );
    return load(db, shuffle(rows.map((r) => r.id), random).slice(0, s.sessionSize));
  }
  const f = filterSql(spec.kind === "theme" ? [spec.category] : s.categories, s.difficulties);
  const retries = await db.getAllAsync<Candidate>(
    `SELECT q.id, q.category FROM questions q JOIN progress p ON p.question_id = q.id
     WHERE p.retry = 1 AND p.last_day < ? AND ${f.sql}`,
    dayKey(now),
    ...f.params,
  );
  const fresh = await db.getAllAsync<Candidate>(
    `SELECT q.id, q.category FROM questions q WHERE ${f.sql} AND q.id NOT IN (SELECT question_id FROM progress)`,
    ...f.params,
  );
  // When everything has been seen: replay known questions, oldest first.
  const replay = await db.getAllAsync<Candidate>(
    `SELECT q.id, q.category FROM questions q JOIN progress p ON p.question_id = q.id
     WHERE p.retry = 0 AND ${f.sql} ORDER BY p.last_at LIMIT ?`,
    ...f.params,
    s.sessionSize,
  );
  return load(db, composeGame({ retries, fresh, replay }, s.sessionSize, random));
}

export async function startGame(db: SQLiteDatabase, spec: GameSpec, questions: number, now = new Date()): Promise<number> {
  const r = await db.runAsync(
    "INSERT INTO games (kind, category, day, started_at, questions) VALUES (?, ?, ?, ?, ?)",
    spec.kind,
    spec.kind === "theme" ? spec.category : null,
    dayKey(now),
    now.toISOString(),
    questions,
  );
  return r.lastInsertRowId;
}

export async function finishGame(db: SQLiteDatabase, gameId: number, now = new Date()): Promise<void> {
  await db.runAsync("UPDATE games SET finished_at = ? WHERE id = ?", now.toISOString(), gameId);
}

/**
 * Record an answer. Only a right answer typed with no help (Cash) takes the
 * question out of the "à revoir" pile; a miss or a Carré/Duo answer puts it in.
 */
export async function recordAnswer(
  db: SQLiteDatabase,
  gameId: number,
  q: GameQuestion,
  { mode, correct }: { mode: AnswerMode; correct: boolean },
  now = new Date(),
): Promise<void> {
  const at = now.toISOString();
  const day = dayKey(now);
  await inTransaction(db, async (txn) => {
    await txn.runAsync(
      `INSERT INTO progress (question_id, attempts, successes, retry, last_day, last_at) VALUES (?, 1, ?, ?, ?, ?)
       ON CONFLICT(question_id) DO UPDATE SET
         attempts = attempts + 1, successes = successes + excluded.successes,
         retry = excluded.retry, last_day = excluded.last_day, last_at = excluded.last_at`,
      q.id,
      correct ? 1 : 0,
      isMastered(mode, correct) ? 0 : 1,
      day,
      at,
    );
    await txn.runAsync(
      "INSERT INTO answers (game_id, question_id, category, mode, correct, points, was_retry, day, answered_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
      gameId,
      q.id,
      q.category,
      mode,
      correct ? 1 : 0,
      points(mode, correct),
      q.retry ? 1 : 0,
      day,
      at,
    );
  });
}

/** Correct a verdict: the player says the typed answer was in fact right. */
export async function overrideAsCorrect(db: SQLiteDatabase, gameId: number, q: GameQuestion): Promise<void> {
  await inTransaction(db, async (txn) => {
    await txn.runAsync("UPDATE progress SET successes = successes + 1, retry = 0 WHERE question_id = ?", q.id);
    await txn.runAsync(
      "UPDATE answers SET correct = 1, mode = 'cash', points = ? WHERE id = (SELECT MAX(id) FROM answers WHERE game_id = ? AND question_id = ?)",
      MODE_POINTS.cash,
      gameId,
      q.id,
    );
  });
}

// ---------------------------------------------------------------- stats

export type Overview = {
  total: number;
  seen: number;
  known: number;
  toReview: number;
  answered: number;
  correct: number;
  games: number;
  /** Consecutive days played, ending today or yesterday. */
  streak: number;
};

export async function overview(db: SQLiteDatabase, now = new Date()): Promise<Overview> {
  const r = await db.getFirstAsync<Omit<Overview, "streak">>(
    `SELECT
       (SELECT COUNT(*) FROM questions) AS total,
       (SELECT COUNT(*) FROM progress p JOIN questions q ON q.id = p.question_id) AS seen,
       (SELECT COUNT(*) FROM progress p JOIN questions q ON q.id = p.question_id WHERE p.retry = 0) AS known,
       (SELECT COUNT(*) FROM progress p JOIN questions q ON q.id = p.question_id WHERE p.retry = 1) AS toReview,
       (SELECT COUNT(*) FROM answers) AS answered,
       (SELECT COUNT(*) FROM answers WHERE correct = 1) AS correct,
       (SELECT COUNT(*) FROM games WHERE finished_at IS NOT NULL) AS games`,
  );
  const days = await db.getAllAsync<{ day: string }>("SELECT DISTINCT day FROM answers ORDER BY day DESC LIMIT 400");
  return {
    ...(r ?? { total: 0, seen: 0, known: 0, toReview: 0, answered: 0, correct: 0, games: 0 }),
    streak: streak(days.map((d) => d.day), dayKey(now), (d) => addDays(d, -1)),
  };
}

export type CategoryStats = { category: CategoryId; total: number; seen: number; answered: number; correct: number };

/** Per theme, within the levels enabled in the settings. */
export async function statsByCategory(db: SQLiteDatabase): Promise<CategoryStats[]> {
  const s = await getSettings(db);
  const rows = await db.getAllAsync<CategoryStats>(
    `SELECT q.category AS category, COUNT(*) AS total, COUNT(p.question_id) AS seen,
       COALESCE((SELECT COUNT(*) FROM answers a WHERE a.category = q.category), 0) AS answered,
       COALESCE((SELECT COUNT(*) FROM answers a WHERE a.category = q.category AND a.correct = 1), 0) AS correct
     FROM questions q LEFT JOIN progress p ON p.question_id = q.id
     WHERE q.difficulty IN (${placeholders(s.difficulties.length)})
     GROUP BY q.category`,
    ...s.difficulties,
  );
  const byId = new Map(rows.map((r) => [r.category, r]));
  return CATEGORY_IDS.map((id) => byId.get(id) ?? { category: id, total: 0, seen: 0, answered: 0, correct: 0 });
}

export type ModeStats = Record<AnswerMode, { answered: number; correct: number }>;

export async function statsByMode(db: SQLiteDatabase): Promise<ModeStats> {
  const rows = await db.getAllAsync<{ mode: AnswerMode; answered: number; correct: number }>(
    "SELECT mode, COUNT(*) AS answered, SUM(correct) AS correct FROM answers GROUP BY mode",
  );
  const out: ModeStats = { cash: { answered: 0, correct: 0 }, carre: { answered: 0, correct: 0 }, duo: { answered: 0, correct: 0 }, pass: { answered: 0, correct: 0 } };
  for (const r of rows) if (r.mode in out) out[r.mode] = { answered: r.answered, correct: r.correct ?? 0 };
  return out;
}

/** Questions a quick game can draw from, with the current settings. */
export async function countAvailable(db: SQLiteDatabase): Promise<number> {
  const s = await getSettings(db);
  const f = filterSql(s.categories, s.difficulties);
  const r = await db.getFirstAsync<{ n: number }>(`SELECT COUNT(*) AS n FROM questions q WHERE ${f.sql}`, ...f.params);
  return r?.n ?? 0;
}

/** Forget every game and answer; settings and questions are kept. */
export async function resetProgress(db: SQLiteDatabase): Promise<void> {
  await inTransaction(db, async (txn) => {
    await txn.execAsync("DELETE FROM progress; DELETE FROM answers; DELETE FROM games;");
  });
}
