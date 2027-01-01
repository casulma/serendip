// Format check for a lot of candidate questions (see docs/charte-questions.md).
// Usage: node content/tools/validate.cjs <lot>        e.g. histoire-a
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const lot = process.argv[2];
const lots = JSON.parse(fs.readFileSync(path.join(__dirname, "lots.json"), "utf8"));
const spec = lots.find((l) => l.lot === lot);
if (!spec) {
  console.error(`lot inconnu : ${lot}`);
  process.exit(2);
}
const file = path.join(ROOT, "candidates", `${lot}.json`);
const letter = lot.slice(lot.lastIndexOf("-") + 1);

const norm = (s) =>
  String(s).normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/œ/g, "oe").replace(/æ/g, "ae").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const words = (s) => String(s).trim().split(/\s+/).filter(Boolean).length;
const STOP = new Set(["le", "la", "les", "un", "une", "des", "de", "du", "et", "en", "au", "aux", "l", "d", "a"]);

let d;
try {
  d = JSON.parse(fs.readFileSync(file, "utf8"));
} catch (e) {
  console.error(`fichier illisible : ${file} (${e.message})`);
  process.exit(2);
}

let errors = 0;
let warnings = 0;
const err = (id, m) => (errors++, console.log(`ERREUR  ${id} : ${m}`));
const warn = (id, m) => (warnings++, console.log(`alerte  ${id} : ${m}`));
const info = (id, m) => console.log(`  (info) ${id} : ${m}`);

if (d.category !== spec.category) err(lot, `"category" doit valoir "${spec.category}"`);
const qs = Array.isArray(d.questions) ? d.questions : [];
if (qs.length < 60) err(lot, `${qs.length} questions : il en faut au moins 60`);
if (qs.length > 130) err(lot, `${qs.length} questions : 130 au plus`);

// Every other lot, to catch repeats.
const others = [];
for (const f of fs.readdirSync(path.join(ROOT, "candidates")).filter((f) => f.endsWith(".json") && f !== `${lot}.json`)) {
  try {
    for (const q of JSON.parse(fs.readFileSync(path.join(ROOT, "candidates", f), "utf8")).questions) others.push(q);
  } catch {
    // another writer's file, half written: ignore
  }
}
const otherText = new Map(others.map((q) => [norm(q.question), q.id]));
const otherAnswer = new Map();
for (const q of others) otherAnswer.set(norm(q.answer), [...(otherAnswer.get(norm(q.answer)) ?? []), q]);

const seenText = new Map();
const seenAnswer = new Map();
let years = 0;
qs.forEach((q, i) => {
  const want = `${spec.category}-${letter}${String(i + 1).padStart(3, "0")}`;
  const id = q.id ?? `(n°${i + 1})`;
  if (q.id !== want) err(id, `identifiant attendu : ${want}`);
  if (![1, 2, 3].includes(q.difficulty)) err(id, "difficulty doit valoir 1, 2 ou 3");

  const question = String(q.question ?? "").trim();
  if (!question.endsWith("?")) err(id, "la question doit finir par « ? »");
  const w = words(question);
  if (w < 4) err(id, `question trop courte (${w} mots)`);
  if (w > 22) err(id, `question trop longue (${w} mots, 22 au plus)`);
  else if (w > 18) warn(id, `question longue (${w} mots) : visez 8 à 15`);
  if ((question.match(/,/g) ?? []).length > 2) warn(id, "plus de deux virgules : un seul indice par question");
  if (/en quelle ann[ée]e (est|fut|naquit) n[ée]/i.test(question)) err(id, "date de naissance interdite");

  const answer = String(q.answer ?? "").trim();
  if (!answer) err(id, "answer vide");
  if (words(answer) > 4) err(id, `réponse trop longue (${words(answer)} mots, 4 au plus)`);
  else if (words(answer) > 3) warn(id, "réponse de 4 mots : visez 1 à 3");
  if (answer.length > 32) err(id, "réponse de plus de 32 caractères");
  if (/^\d{3,4}$/.test(answer)) years++;

  if (!Array.isArray(q.accept)) err(id, "accept doit être une liste");
  const good = [answer, ...(q.accept ?? [])].map(norm);
  if (!Array.isArray(q.choices) || q.choices.length !== 3) err(id, "il faut exactement 3 choices");
  else {
    const c = q.choices.map(norm);
    if (new Set(c).size !== 3) err(id, "choices en double");
    if (c.some((x) => good.includes(x))) err(id, "une fausse proposition est une bonne réponse");
    if (q.choices.some((x) => words(x) > 5 || String(x).length > 36)) warn(id, "une proposition est bien plus longue que les autres réponses possibles");
  }

  const e = words(q.explanation ?? "");
  if (e < 6) err(id, `explication trop courte (${e} mots)`);
  if (e > 32) err(id, `explication trop longue (${e} mots, 32 au plus)`);
  if (!String(q.wikipedia ?? "").trim()) err(id, "wikipedia vide");

  // The whole answer given away by the question.
  const qw = new Set(norm(question).split(" "));
  const aw = norm(answer).split(" ").filter((x) => x && !STOP.has(x));
  if (aw.length && aw.every((x) => qw.has(x))) err(id, "la question contient la réponse");

  const k = norm(question);
  if (seenText.has(k)) err(id, `même énoncé que ${seenText.get(k)}`);
  seenText.set(k, id);
  if (otherText.has(k)) err(id, `même énoncé que ${otherText.get(k)} (autre lot)`);
  const a = norm(answer);
  if (seenAnswer.has(a)) warn(id, `même réponse que ${seenAnswer.get(a)} dans ce lot : deux faits vraiment différents ?`);
  seenAnswer.set(a, id);
  for (const o of otherAnswer.get(a) ?? []) info(id, `réponse « ${answer} » aussi dans ${o.id} : « ${o.question} »`);
});

if (years > Math.ceil(qs.length / 20)) err(lot, `${years} réponses sont des années : 1 sur 20 au plus`);
const dist = [1, 2, 3].map((k) => qs.filter((q) => q.difficulty === k).length);
const avg = qs.length ? (qs.reduce((n, q) => n + words(q.question ?? ""), 0) / qs.length).toFixed(1) : "0";
console.log(`${errors ? `ERREURS ${errors}` : "OK"} — ${qs.length} questions, niveaux ${dist.join("/")}, ${warnings} alertes, ${avg} mots par question en moyenne`);
process.exit(errors ? 1 : 0);
