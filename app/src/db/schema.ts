import type { SQLiteDatabase } from "expo-sqlite";

// Each entry upgrades the schema by one version. Never edit a shipped entry:
// add a new one, so existing installs keep their data.
const MIGRATIONS: string[] = [
  `
  CREATE TABLE meta (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);
  CREATE TABLE settings (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);

  -- Content from the pack; replaced wholesale when the pack version changes.
  CREATE TABLE questions (
    id TEXT PRIMARY KEY NOT NULL,
    category TEXT NOT NULL,
    difficulty INTEGER NOT NULL,
    data TEXT NOT NULL
  );
  CREATE INDEX questions_category ON questions(category, difficulty);

  CREATE TABLE progress (
    question_id TEXT PRIMARY KEY NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0,
    successes INTEGER NOT NULL DEFAULT 0,
    retry INTEGER NOT NULL DEFAULT 0,
    last_day TEXT NOT NULL,
    last_at TEXT NOT NULL
  );
  CREATE INDEX progress_retry ON progress(retry, last_day);
  CREATE TABLE answers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    question_id TEXT NOT NULL,
    category TEXT NOT NULL,
    correct INTEGER NOT NULL,
    hinted INTEGER NOT NULL,
    was_retry INTEGER NOT NULL,
    answered_at TEXT NOT NULL
  );
  `,
  // Question bank v3: every question is new, so earlier progress means nothing.
  // Answers now record how they were given (cash, carré, duo) and belong to a game.
  `
  DROP TABLE progress;
  DROP TABLE answers;

  -- User progress, keyed by question id.
  -- retry = 1: missed, or found only with choices; it comes back marked "à revoir".
  CREATE TABLE progress (
    question_id TEXT PRIMARY KEY NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0,
    successes INTEGER NOT NULL DEFAULT 0,
    retry INTEGER NOT NULL DEFAULT 0,
    last_day TEXT NOT NULL,
    last_at TEXT NOT NULL
  );
  CREATE INDEX progress_retry ON progress(retry, last_day);

  CREATE TABLE games (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    kind TEXT NOT NULL,
    category TEXT,
    day TEXT NOT NULL,
    started_at TEXT NOT NULL,
    finished_at TEXT,
    questions INTEGER NOT NULL
  );

  CREATE TABLE answers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    game_id INTEGER NOT NULL,
    question_id TEXT NOT NULL,
    category TEXT NOT NULL,
    mode TEXT NOT NULL,
    correct INTEGER NOT NULL,
    points INTEGER NOT NULL,
    was_retry INTEGER NOT NULL,
    day TEXT NOT NULL,
    answered_at TEXT NOT NULL
  );
  CREATE INDEX answers_game ON answers(game_id);
  CREATE INDEX answers_day ON answers(day);
  `,
];

export async function migrate(db: SQLiteDatabase): Promise<void> {
  await db.execAsync("PRAGMA journal_mode = WAL;");
  const row = await db.getFirstAsync<{ user_version: number }>("PRAGMA user_version");
  let version = row?.user_version ?? 0;
  while (version < MIGRATIONS.length) {
    await db.withTransactionAsync(async () => {
      await db.execAsync(MIGRATIONS[version]!);
      await db.execAsync(`PRAGMA user_version = ${version + 1}`);
    });
    version++;
  }
}

let exclusiveSupported = true;

/**
 * Run statements in one transaction. Native builds use an exclusive
 * transaction; the web build (local previews only) has none, so it falls back.
 */
export async function inTransaction(db: SQLiteDatabase, task: (txn: SQLiteDatabase) => Promise<void>): Promise<void> {
  if (exclusiveSupported) {
    try {
      await db.withExclusiveTransactionAsync((txn) => task(txn as unknown as SQLiteDatabase));
      return;
    } catch (e) {
      if (!String(e).includes("not supported")) throw e;
      exclusiveSupported = false;
    }
  }
  await db.withTransactionAsync(() => task(db));
}
