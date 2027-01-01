import { existsSync } from "node:fs";
import { mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { ROOT } from "./bank.js";
import { CATEGORIES, type CategoryId } from "./categories.js";
import { normalize } from "./normalize.js";
import type { Question } from "./schema.js";

// From the candidate lots and the jury's verdicts to the question bank.
// A candidate enters content/questions/ only when a juror has judged it blind,
// the selector has not put it among the weakest 15 % of its lot, and nothing
// else speaks against it. Its level is the one the jury measured.
// Usage: tsx src/select.ts

type Verdict = { cash: number; carre: number; connu: 0 | 1; flag?: string; note?: string };
type Lot = { lot: string; category: CategoryId };
/** Hand-made rulings after review: see content/tools/decisions.json. */
type Decisions = { drop: Record<string, string>; keep: string[]; patch: Record<string, Partial<Question>> };

const readJson = async <T>(file: string): Promise<T> => JSON.parse(await readFile(file, "utf8")) as T;

/** Level from the share of the public that answers with no help. */
export const levelFor = (cash: number): 1 | 2 | 3 => (cash >= 68 ? 1 : cash >= 42 ? 2 : 3);

/** Why a judged candidate is left out; undefined when it is kept. */
export function rejection(verdicts: Verdict[], blindMatches: boolean[]): string | undefined {
  const mean = (f: (v: Verdict) => number) => verdicts.reduce((n, v) => n + f(v), 0) / verdicts.length;
  const flags = verdicts.map((v) => v.flag ?? "").filter(Boolean);
  const cash = mean((v) => v.cash);
  if (flags.includes("faux")) return "jugée fausse";
  if (flags.includes("ambigu")) return "jugée ambiguë";
  if (flags.includes("date")) return "peut se périmer";
  if (flags.includes("propositions")) return "propositions à revoir";
  if (flags.filter((f) => f === "pointu").length === verdicts.length || (flags.includes("pointu") && cash < 50)) return "jugée pointue";
  const unknown = verdicts.filter((v) => v.connu === 0).length;
  if (unknown === verdicts.length || (unknown > 0 && cash < 40)) return "réponse peu connue du public";
  if (blindMatches.every((m) => !m)) return "aucun juré n'a donné la réponse attendue";
  // Jurors know the answers and tend to be optimistic: be strict at the bottom.
  if (cash < 25 || mean((v) => v.carre) < 48) return "trop difficile";
  return undefined;
}

const tokens = (s: string) => new Set(normalize(s).split(" ").filter((w) => w.length > 3));
const overlap = (a: Set<string>, b: Set<string>) => [...a].filter((w) => b.has(w)).length / Math.max(1, Math.min(a.size, b.size));

async function main() {
  const lots = await readJson<Lot[]>(join(ROOT, "tools", "lots.json"));
  const decisionsFile = join(ROOT, "tools", "decisions.json");
  const decisions: Decisions = existsSync(decisionsFile) ? await readJson(decisionsFile) : { drop: {}, keep: [], patch: {} };
  // Loaded lazily: the tool is plain CommonJS shared with the jurors.
  // @ts-expect-error plain CommonJS tool, without type declarations
  const { matches } = (await import("../tools/jury.cjs")).default as { matches: (given: string, q: Question) => boolean };

  type Kept = Question & { category: CategoryId; cash: number };
  const kept: Kept[] = [];
  const reasons = new Map<string, number>();
  const dropped: string[] = [];
  const count = (r: string) => reasons.set(r, (reasons.get(r) ?? 0) + 1);
  let candidates = 0;

  for (const { lot, category } of lots) {
    const file = join(ROOT, "candidates", `${lot}.json`);
    if (!existsSync(file)) continue;
    const { questions } = await readJson<{ questions: Question[] }>(file);
    const juries: { verdicts: Record<string, Verdict>; blind: Record<string, string> }[] = [];
    for (const juror of ["1", "2", "3"]) {
      const v = join(ROOT, "jury", `${lot}.${juror}.json`);
      const b = join(ROOT, "jury", `${lot}.${juror}.blind.json`);
      if (existsSync(v) && existsSync(b)) juries.push({ verdicts: await readJson(v), blind: await readJson(b) });
    }
    const selectorFile = join(ROOT, "jury", `${lot}.3.json`);
    const weak = existsSync(selectorFile) ? (await readJson<{ weak: Record<string, string> }>(selectorFile)).weak : undefined;
    for (const original of questions) {
      candidates++;
      const q = { ...original, ...decisions.patch[original.id] };
      const judged = juries.filter((j) => j.verdicts[q.id]);
      let reason: string | undefined;
      if (decisions.drop[q.id]) reason = `écartée à la relecture : ${decisions.drop[q.id]}`;
      else if (judged.length < 1) reason = "pas encore jugée";
      else if (!weak) reason = "pas encore passée devant le sélectionneur";
      else if (weak[q.id] && !decisions.keep.includes(q.id)) reason = `écartée par le sélectionneur : ${weak[q.id]}`;
      else if (!decisions.keep.includes(q.id))
        reason = rejection(
          judged.map((j) => j.verdicts[q.id]!),
          judged.map((j) => matches(j.blind[q.id] ?? "", q)),
        );
      if (reason) {
        count(reason.replace(/ : .*$/, ""));
        if (judged.length >= 1) dropped.push(`- \`${q.id}\` ${reason} — ${q.question} → **${q.answer}**${judged.map((j) => (j.verdicts[q.id]!.note ? ` · ${j.verdicts[q.id]!.note}` : "")).join("")}`);
        continue;
      }
      const cash = judged.reduce((n, j) => n + j.verdicts[q.id]!.cash, 0) / judged.length;
      kept.push({ ...q, difficulty: levelFor(cash), category, cash });
    }
  }

  // The same fact asked twice (often by two lots): keep the better-known version.
  const byAnswer = new Map<string, Kept[]>();
  for (const q of kept) byAnswer.set(normalize(q.answer), [...(byAnswer.get(normalize(q.answer)) ?? []), q]);
  const duplicates = new Set<string>();
  const sameAnswer: string[] = [];
  for (const group of byAnswer.values()) {
    if (group.length < 2) continue;
    const sorted = [...group].sort((a, b) => b.cash - a.cash);
    const winners: Kept[] = [];
    for (const q of sorted) {
      if (winners.some((w) => overlap(tokens(w.question), tokens(q.question)) >= 0.6)) duplicates.add(q.id);
      else winners.push(q);
    }
    if (winners.length > 1) sameAnswer.push(`- **${group[0]!.answer}** : ${winners.map((q) => `\`${q.id}\` ${q.question}`).join(" · ")}`);
  }
  for (let i = 0; i < duplicates.size; i++) count("doublon d'une autre question");
  const bank = kept.filter((q) => !duplicates.has(q.id));

  await rm(join(ROOT, "questions"), { recursive: true, force: true });
  await mkdir(join(ROOT, "questions"), { recursive: true });
  const lines = ["# Sélection de la banque", "", `- Candidates : **${candidates}**`, `- Retenues : **${bank.length}**`, "", "## Par thème", "", "| Thème | Retenues | Facile / Moyen / Corsé |", "|---|---:|---|"];
  for (const c of CATEGORIES) {
    const own = bank.filter((q) => q.category === c.id).sort((a, b) => a.id.localeCompare(b.id));
    if (own.length === 0) continue;
    const questions = own.map(({ category: _c, cash: _s, ...q }) => q);
    await writeFile(join(ROOT, "questions", `${c.id}.json`), JSON.stringify({ category: c.id, questions }, null, 1) + "\n");
    lines.push(`| ${c.label} | ${own.length} | ${[1, 2, 3].map((d) => own.filter((q) => q.difficulty === d).length).join(" / ")} |`);
  }
  lines.push("", "## Candidates écartées, par motif", "", ...[...reasons].sort((a, b) => b[1] - a[1]).map(([r, n]) => `- ${r} : ${n}`));
  lines.push("", "## Même réponse, questions différentes (à relire)", "", ...sameAnswer);
  lines.push("", "## Détail des candidates écartées par le jury", "", ...dropped);
  await mkdir(join(ROOT, "out"), { recursive: true });
  await writeFile(join(ROOT, "out", "report-selection.md"), lines.join("\n") + "\n");

  const levels = [1, 2, 3].map((d) => bank.filter((q) => q.difficulty === d).length);
  console.log(`[select] ${bank.length} questions retenues sur ${candidates} candidates, niveaux ${levels.join("/")} → out/report-selection.md`);
  for (const [r, n] of [...reasons].sort((a, b) => b[1] - a[1])) console.log(`  ${n}\t${r}`);
  void readdir;
}

if (process.argv[1]?.endsWith("select.ts")) {
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
