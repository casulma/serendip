import { beforeEach, describe, expect, it } from "vitest";
import type { SQLiteDatabase } from "expo-sqlite";
import type { Pack, Question } from "../src/pack/types";
import { fakeDb } from "./fakeSqlite";

const CATS = ["histoire", "geographie", "sciences"] as const;
const QUESTIONS: Question[] = CATS.flatMap((category) =>
  Array.from({ length: 10 }, (_, i) => ({
    id: `${category}-a${String(i + 1).padStart(3, "0")}`,
    category,
    difficulty: ((i % 3) + 1) as 1 | 2 | 3,
    question: `Question ${category} ${i} ?`,
    answer: `Réponse ${i}`,
    accept: [],
    choices: ["A", "B", "C"],
    explanation: "Une explication suffisamment longue pour le test.",
    wikipedia: "Test",
  })),
);
const PACK: Pack = { version: "9.9.9", questions: QUESTIONS };
const tiny = { version: PACK.version, load: () => PACK };

const { migrate } = await import("../src/db/schema");
const { importPackIfNeeded, installedPackVersion } = await import("../src/db/importPack");
const repo = await import("../src/db/repo");

let db: SQLiteDatabase;
beforeEach(async () => {
  db = fakeDb();
  await migrate(db);
  await importPackIfNeeded(db, tiny);
});

const day = (d: number, h = 12) => new Date(2027, 0, d, h);
let s = 7;
const rand = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
const quick = { kind: "rapide" } as const;

/** Play a whole game the same way for every question. */
async function play(spec: Parameters<typeof repo.drawGame>[1], at: Date, answer: { mode: "cash" | "carre" | "duo" | "pass"; correct: boolean }) {
  const questions = await repo.drawGame(db, spec, at, rand);
  const gameId = await repo.startGame(db, spec, questions.length, at);
  for (const q of questions) await repo.recordAnswer(db, gameId, q, answer, at);
  await repo.finishGame(db, gameId, at);
  return { questions, gameId };
}

describe("pack import", () => {
  it("imports once and records its version", async () => {
    expect(await installedPackVersion(db)).toBe("9.9.9");
    let loads = 0;
    await importPackIfNeeded(db, { version: "9.9.9", load: () => (loads++, PACK) });
    expect(loads).toBe(0);
    expect((await repo.overview(db)).total).toBe(30);
  });

  it("drops progress on questions that left the bank, keeps the rest", async () => {
    const { questions } = await play(quick, day(4), { mode: "cash", correct: true });
    const kept = questions[0]!;
    await importPackIfNeeded(db, { version: "10.0.0", load: () => ({ version: "10.0.0", questions: [kept] }) });
    const o = await repo.overview(db);
    expect([o.total, o.seen]).toEqual([1, 1]);
  });

  it("imports the real bundled pack", async () => {
    const real = fakeDb();
    await migrate(real);
    await importPackIfNeeded(real);
    expect((await repo.overview(real)).total).toBeGreaterThanOrEqual(3000);
  });
});

describe("drawing a game", () => {
  it("serves unseen questions across themes, within the settings", async () => {
    const game = await repo.drawGame(db, quick, day(4), rand);
    expect(game).toHaveLength(10);
    expect(new Set(game.map((q) => q.category)).size).toBe(3);
    expect(game.every((q) => !q.retry)).toBe(true);

    await repo.saveSettings(db, { ...repo.DEFAULT_SETTINGS, categories: ["histoire"], difficulties: [1], sessionSize: 5 });
    const only = await repo.drawGame(db, quick, day(4), rand);
    expect(only.every((q) => q.category === "histoire" && q.difficulty === 1)).toBe(true);
    expect(only).toHaveLength(4); // 4 easy history questions in the test pack
  });

  it("plays one theme whatever the themes of the quick game", async () => {
    await repo.saveSettings(db, { ...repo.DEFAULT_SETTINGS, categories: ["histoire"] });
    const game = await repo.drawGame(db, { kind: "theme", category: "sciences" }, day(4), rand);
    expect(game).toHaveLength(10);
    expect(game.every((q) => q.category === "sciences")).toBe(true);
  });

  it("falls back on default settings when saved ones are unusable", async () => {
    await db.runAsync("INSERT OR REPLACE INTO settings (key, value) VALUES ('settings', ?)", JSON.stringify({ categories: ["disparue"], difficulties: [] }));
    const st = await repo.getSettings(db);
    expect(st.categories).toEqual(repo.DEFAULT_SETTINGS.categories);
    expect(st.difficulties).toEqual([1, 2, 3]);
    expect(st.startMode).toBe("choice");
  });
});

describe("questions to review", () => {
  it("brings a missed question back the next day, flagged, then clears it once typed right", async () => {
    const [first, second] = await repo.drawGame(db, quick, day(4), rand);
    const gameId = await repo.startGame(db, quick, 2, day(4));
    await repo.recordAnswer(db, gameId, first!, { mode: "cash", correct: false }, day(4));
    await repo.recordAnswer(db, gameId, second!, { mode: "cash", correct: true }, day(4));
    expect((await repo.overview(db)).toReview).toBe(1);

    // Not on the same day…
    expect((await repo.drawGame(db, quick, day(4, 18), rand)).some((q) => q.id === first!.id)).toBe(false);
    // …but the next day, flagged.
    const next = await repo.drawGame(db, quick, day(5), rand);
    const back = next.find((q) => q.id === first!.id);
    expect(back?.retry).toBe(true);
    expect(next.some((q) => q.id === second!.id)).toBe(false);

    await repo.recordAnswer(db, gameId, back!, { mode: "cash", correct: true }, day(5));
    const o = await repo.overview(db);
    expect([o.toReview, o.known]).toEqual([0, 2]);
    const answers = await db.getAllAsync<{ was_retry: number; points: number }>("SELECT was_retry, points FROM answers ORDER BY id");
    expect(answers).toEqual([
      { was_retry: 0, points: 0 },
      { was_retry: 0, points: 3 },
      { was_retry: 1, points: 3 },
    ]);
  });

  it("keeps a question found with Carré or Duo to review, with its points", async () => {
    const [q] = await repo.drawGame(db, quick, day(4), rand);
    const gameId = await repo.startGame(db, quick, 1, day(4));
    await repo.recordAnswer(db, gameId, q!, { mode: "carre", correct: true }, day(4));
    let o = await repo.overview(db);
    expect([o.toReview, o.correct, o.known]).toEqual([1, 1, 0]);

    await repo.recordAnswer(db, gameId, { ...q!, retry: true }, { mode: "duo", correct: true }, day(5));
    expect((await repo.overview(db)).toReview).toBe(1);
    await repo.recordAnswer(db, gameId, { ...q!, retry: true }, { mode: "cash", correct: true }, day(6));
    o = await repo.overview(db);
    expect([o.toReview, o.known]).toEqual([0, 1]);
    const pts = await db.getAllAsync<{ points: number }>("SELECT points FROM answers ORDER BY id");
    expect(pts.map((p) => p.points)).toEqual([2, 1, 3]);
  });

  it("reviews mistakes at any time, and lets the player override a verdict", async () => {
    const [q] = await repo.drawGame(db, quick, day(4), rand);
    const gameId = await repo.startGame(db, quick, 1, day(4));
    await repo.recordAnswer(db, gameId, q!, { mode: "cash", correct: false }, day(4));
    const review = await repo.drawGame(db, { kind: "revision" }, day(4), rand);
    expect(review.map((x) => x.id)).toEqual([q!.id]);
    expect(review[0]!.retry).toBe(true);

    await repo.overrideAsCorrect(db, gameId, q!);
    const o = await repo.overview(db);
    expect([o.toReview, o.correct]).toEqual([0, 1]);
    expect(await db.getFirstAsync("SELECT mode, points FROM answers")).toEqual({ mode: "cash", points: 3 });
  });
});

describe("stats", () => {
  it("counts finished games, the streak and answers per theme and per mode", async () => {
    await play(quick, day(3), { mode: "carre", correct: true });
    const { questions } = await play(quick, day(4), { mode: "cash", correct: false });
    // An abandoned game is not counted.
    await repo.startGame(db, quick, 10, day(4));

    const o = await repo.overview(db, day(4));
    expect([o.games, o.streak, o.answered, o.correct]).toEqual([2, 2, 20, 10]);
    expect((await repo.overview(db, day(6))).streak).toBe(0);

    const themes = await repo.statsByCategory(db);
    expect(themes.map((c) => c.category)).toEqual(expect.arrayContaining(["histoire", "geographie", "sciences", "musique"]));
    expect(themes.find((c) => c.category === "musique")!.total).toBe(0);
    expect(themes.reduce((n, c) => n + c.answered, 0)).toBe(20);
    expect(themes.find((c) => c.category === questions[0]!.category)!.total).toBe(10);

    const modes = await repo.statsByMode(db);
    expect(modes.carre).toEqual({ answered: 10, correct: 10 });
    expect(modes.cash).toEqual({ answered: 10, correct: 0 });
  });

  it("erases progress but keeps questions and settings", async () => {
    await repo.saveSettings(db, { ...repo.DEFAULT_SETTINGS, sessionSize: 5 });
    await play(quick, day(4), { mode: "cash", correct: false });
    await repo.resetProgress(db);
    const o = await repo.overview(db);
    expect([o.total, o.seen, o.answered, o.games, o.toReview]).toEqual([30, 0, 0, 0, 0]);
    expect((await repo.getSettings(db)).sessionSize).toBe(5);
  });

  it("upgrades a database from before the bank v3, dropping its old progress", async () => {
    const old = fakeDb();
    await old.execAsync(`
      CREATE TABLE meta (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);
      CREATE TABLE settings (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);
      CREATE TABLE questions (id TEXT PRIMARY KEY NOT NULL, category TEXT NOT NULL, difficulty INTEGER NOT NULL, data TEXT NOT NULL);
      CREATE TABLE progress (question_id TEXT PRIMARY KEY NOT NULL, attempts INTEGER NOT NULL DEFAULT 0, successes INTEGER NOT NULL DEFAULT 0, retry INTEGER NOT NULL DEFAULT 0, last_day TEXT NOT NULL, last_at TEXT NOT NULL);
      CREATE TABLE answers (id INTEGER PRIMARY KEY AUTOINCREMENT, question_id TEXT NOT NULL, category TEXT NOT NULL, correct INTEGER NOT NULL, hinted INTEGER NOT NULL, was_retry INTEGER NOT NULL, answered_at TEXT NOT NULL);
      INSERT INTO progress VALUES ('histoire-001', 1, 0, 1, '2026-11-04', '2026-11-04T10:00:00.000Z');
      INSERT INTO answers (question_id, category, correct, hinted, was_retry, answered_at) VALUES ('histoire-001', 'histoire', 0, 0, 0, '2026-11-04T10:00:00.000Z');
      INSERT INTO settings VALUES ('settings', '{"sessionSize":20}');
      PRAGMA user_version = 1;
    `);
    await migrate(old);
    await importPackIfNeeded(old, tiny);
    const o = await repo.overview(old);
    expect([o.total, o.seen, o.answered, o.toReview]).toEqual([30, 0, 0, 0]);
    expect((await repo.getSettings(old)).sessionSize).toBe(20);
  });
});
