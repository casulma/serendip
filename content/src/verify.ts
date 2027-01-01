import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { loadBank, proportions, ROOT, type Issue } from "./bank.js";
import { normalize } from "./normalize.js";
import type { PackQuestion } from "./schema.js";
import { isDisambiguation, rawPage, redirectTarget } from "./wikipedia.js";

// Each question must be backed by its Wikipédia article: the article exists
// under the cited title and contains the answer (or an accepted variant).
// The check is mechanical: it catches invented answers and wrong articles, not
// every possible error, which is what the jury is for.

export type Verdict = "ok" | "article introuvable" | "page d'homonymie" | "redirection" | "réponse absente de l'article";

export async function verify(questions: PackQuestion[]): Promise<Map<string, Verdict>> {
  const out = new Map<string, Verdict>();
  const normalized = new Map<string, string>();
  let done = 0;
  for (const q of questions) {
    const text = await rawPage(q.wikipedia);
    if (++done % 250 === 0) console.log(`[verify] ${done}/${questions.length}`);
    if (!text) out.set(q.id, "article introuvable");
    else if (redirectTarget(text)) out.set(q.id, "redirection");
    else if (isDisambiguation(text)) out.set(q.id, "page d'homonymie");
    else {
      let hay = normalized.get(q.wikipedia);
      if (hay === undefined) {
        hay = ` ${normalize(text)} `;
        normalized.set(q.wikipedia, hay);
      }
      out.set(q.id, [q.answer, ...q.accept].some((a) => hay!.includes(` ${normalize(a)} `)) ? "ok" : "réponse absente de l'article");
    }
  }
  return out;
}

async function main() {
  const { questions, issues } = await loadBank();
  const verdicts = await verify(questions);
  await mkdir(join(ROOT, "out"), { recursive: true });
  await writeFile(join(ROOT, "out", "verification.json"), JSON.stringify(Object.fromEntries(verdicts), null, 1) + "\n");
  await writeFile(join(ROOT, "out", "report-questions.md"), report(questions, issues, verdicts));
  const ok = [...verdicts.values()].filter((v) => v === "ok").length;
  console.log(`[verify] ${ok}/${questions.length} vérifiées, ${issues.filter((i) => i.level === "erreur").length} erreurs → out/report-questions.md`);
}

function report(questions: PackQuestion[], issues: Issue[], verdicts: Map<string, Verdict>): string {
  const lines = ["# Rapport — banque de questions", ""];
  const ok = questions.filter((q) => verdicts.get(q.id) === "ok").length;
  lines.push(`- Questions : **${questions.length}**`, `- Vérifiées contre Wikipédia : **${ok}**`, "");
  lines.push("## Par thème", "", "| Thème | Questions | Facile / Moyen / Corsé | Vérifiées |", "|---|---:|---|---:|");
  for (const c of proportions(questions)) {
    const v = questions.filter((q) => q.category === c.id && verdicts.get(q.id) === "ok").length;
    lines.push(`| ${c.label} | ${c.count} | ${c.byDifficulty.join(" / ")} | ${v} |`);
  }
  const errors = issues.filter((i) => i.level === "erreur");
  const warnings = issues.filter((i) => i.level === "alerte");
  lines.push("", `## Erreurs (${errors.length})`, "", ...errors.map((i) => `- \`${i.id}\` ${i.message}`));
  lines.push("", `## Alertes (${warnings.length})`, "", ...warnings.map((i) => `- \`${i.id}\` ${i.message}`));
  const failed = questions.filter((q) => verdicts.get(q.id) !== "ok");
  lines.push("", `## Non vérifiées (${failed.length}) — exclues du pack tant qu'elles ne sont pas corrigées`, "");
  for (const q of failed) lines.push(`- \`${q.id}\` ${verdicts.get(q.id)} : ${q.question} → **${q.answer}** (article « ${q.wikipedia} »)`);
  return lines.join("\n") + "\n";
}

if (process.argv[1]?.endsWith("verify.ts")) {
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
