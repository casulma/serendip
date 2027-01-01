// Tools for the blind jury (see content/tools/brief-jury.md).
//   node content/tools/jury.cjs blind <lot>            → prints the questions of a lot, without answers
//   node content/tools/jury.cjs reveal <lot> <juror>   → after the blind answers are saved, prints each
//                                                         question with its key, its choices and the juror's answer
//   node content/tools/jury.cjs check <lot> <juror>    → checks the juror's final file
//   node content/tools/jury.cjs full <lot>             → for the selector: every question with its answer and choices
//   node content/tools/jury.cjs checksel <lot>         → checks the selector's file (<lot>.3.json)
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const [cmd, lot, juror] = process.argv.slice(2);
const candidates = () => JSON.parse(fs.readFileSync(path.join(ROOT, "candidates", `${lot}.json`), "utf8")).questions;
const blindFile = path.join(ROOT, "jury", `${lot}.${juror}.blind.json`);
const finalFile = path.join(ROOT, "jury", `${lot}.${juror}.json`);
const FLAGS = ["", "ambigu", "pointu", "faux", "date", "propositions"];

// Same forgiving comparison as the app's answer checker, in short.
const norm = (s) =>
  String(s).normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/œ/g, "oe").replace(/æ/g, "ae").replace(/\([^)]*\)/g, " ").replace(/[^\p{L}\p{N}]+/gu, " ").trim().replace(/^(le|la|les|l|un|une|des|du|de|d)\s+/, "");
function distance(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}
function matches(given, q) {
  const g = norm(given);
  if (!g) return false;
  const forms = [q.answer, ...(q.accept ?? [])].map(norm);
  const last = norm(q.answer.trim().split(/\s+/).pop());
  if (/^\p{Lu}/u.test(q.answer) && q.answer.trim().split(/\s+/).length >= 2 && last.length >= 4) forms.push(last);
  return forms.some((f) => f === g || (!/\d/.test(f + g) && distance(f, g) <= (f.length <= 3 ? 0 : f.length <= 6 ? 1 : 2)) || (g.length >= 4 && (` ${g} `.includes(` ${f} `) || ` ${f} `.includes(` ${g} `))));
}
module.exports = { matches, norm };

if (cmd === "blind") {
  for (const q of candidates()) console.log(`${q.id}\t${q.question}`);
} else if (cmd === "reveal") {
  if (!fs.existsSync(blindFile)) {
    console.error(`Enregistre d'abord tes réponses à l'aveugle dans ${blindFile}`);
    process.exit(2);
  }
  const blind = JSON.parse(fs.readFileSync(blindFile, "utf8"));
  const qs = candidates();
  const missing = qs.filter((q) => typeof blind[q.id] !== "string");
  if (missing.length) {
    console.error(`Il manque ${missing.length} réponses à l'aveugle (par exemple ${missing[0].id}). Une réponse vide "" est permise si tu ne sais pas.`);
    process.exit(2);
  }
  for (const q of qs) {
    const ok = matches(blind[q.id], q);
    console.log(`${q.id} [${ok ? "=" : blind[q.id] ? "≠" : "∅"}] ${q.question}`);
    console.log(`   réponse attendue : ${q.answer}${q.accept?.length ? ` (aussi : ${q.accept.join(", ")})` : ""} | ta réponse : ${blind[q.id] || "—"}`);
    console.log(`   propositions : ${q.choices.join(" / ")} | niveau proposé : ${q.difficulty}`);
    console.log(`   explication : ${q.explanation}`);
  }
} else if (cmd === "check") {
  const qs = candidates();
  const v = JSON.parse(fs.readFileSync(finalFile, "utf8"));
  let bad = 0;
  for (const q of qs) {
    const r = v[q.id];
    const problem = !r
      ? "absent"
      : !Number.isInteger(r.cash) || r.cash < 0 || r.cash > 100
        ? "cash doit être un entier de 0 à 100"
        : !Number.isInteger(r.carre) || r.carre < 0 || r.carre > 100
          ? "carre doit être un entier de 0 à 100"
          : r.carre < r.cash
            ? "carre ne peut pas être inférieur à cash"
            : ![0, 1].includes(r.connu)
              ? "connu doit valoir 0 ou 1"
              : !FLAGS.includes(r.flag ?? "")
                ? `flag inconnu (permis : ${FLAGS.filter(Boolean).join(", ")}, ou vide)`
                : r.flag && !String(r.note ?? "").trim()
                  ? "un flag demande une note qui l'explique"
                  : "";
    if (problem) {
      bad++;
      console.log(`ERREUR ${q.id} : ${problem}`);
    }
  }
  const extra = Object.keys(v).filter((id) => !qs.some((q) => q.id === id));
  if (extra.length) {
    bad++;
    console.log(`ERREUR : ids inconnus (${extra.slice(0, 3).join(", ")})`);
  }
  console.log(bad ? `ERREURS ${bad}` : `OK — ${qs.length} questions jugées`);
  process.exit(bad ? 1 : 0);
} else if (cmd === "full") {
  for (const q of candidates()) console.log(`${q.id}\t${q.question} → ${q.answer} | ${q.choices.join(" / ")} | ${q.explanation}`);
} else if (cmd === "checksel") {
  const qs = candidates();
  const v = JSON.parse(fs.readFileSync(path.join(ROOT, "jury", `${lot}.3.json`), "utf8"));
  const want = Math.round(qs.length * 0.15);
  const weak = Object.keys(v.weak ?? {});
  let bad = 0;
  const unknown = weak.filter((id) => !qs.some((q) => q.id === id));
  if (unknown.length) (bad++, console.log(`ERREUR : ids inconnus (${unknown.slice(0, 3).join(", ")})`));
  if (weak.length !== want) (bad++, console.log(`ERREUR : ${weak.length} questions désignées, il en faut exactement ${want} (15 % de ${qs.length})`));
  if (weak.some((id) => !String(v.weak[id] ?? "").trim())) (bad++, console.log("ERREUR : chaque question désignée a besoin d'un motif"));
  console.log(bad ? `ERREURS ${bad}` : `OK — ${weak.length} questions désignées sur ${qs.length}`);
  process.exit(bad ? 1 : 0);
} else if (require.main === module) {
  console.error("usage : jury.cjs blind|reveal|check|full|checksel <lot> [juré]");
  process.exit(2);
}
