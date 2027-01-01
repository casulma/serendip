import type { SQLiteDatabase } from "expo-sqlite";
import type { Pack } from "../pack/types";
import { PACK_VERSION } from "../pack/version.generated";
import { inTransaction } from "./schema";

let bundled: Pack | undefined;
function loadPack(): Pack {
  // Required lazily: only evaluated when an import is actually needed.
  bundled ??= require("../../assets/pack/pack.json") as Pack;
  return bundled;
}

export async function installedPackVersion(db: SQLiteDatabase): Promise<string | undefined> {
  const row = await db.getFirstAsync<{ value: string }>("SELECT value FROM meta WHERE key = 'pack_version'");
  return row?.value;
}

/**
 * Replace the question table with the bundled pack when its version differs
 * from the installed one. Progress on questions that still exist is kept;
 * progress on questions that left the bank is dropped.
 */
export async function importPackIfNeeded(
  db: SQLiteDatabase,
  { version = PACK_VERSION, load = loadPack }: { version?: string; load?: () => Pack } = {},
): Promise<void> {
  if ((await installedPackVersion(db)) === version) return;
  const pack = load();
  const questions = Array.isArray(pack.questions) ? pack.questions : [];
  await inTransaction(db, async (txn) => {
    await txn.execAsync("DELETE FROM questions;");
    const insert = await txn.prepareAsync("INSERT INTO questions (id, category, difficulty, data) VALUES (?, ?, ?, ?)");
    try {
      for (const q of questions) await insert.executeAsync(q.id, q.category, q.difficulty, JSON.stringify(q));
    } finally {
      await insert.finalizeAsync();
    }
    await txn.execAsync("DELETE FROM progress WHERE question_id NOT IN (SELECT id FROM questions);");
    await txn.runAsync("INSERT OR REPLACE INTO meta (key, value) VALUES ('pack_version', ?)", pack.version);
  });
}
