// Check a lot of candidate questions against Wikipédia FR: the cited article
// must exist under its exact title and contain the answer (or an accepted variant).
// Usage: node content/tools/wikicheck.cjs <lot> [--fix]
//   --fix  rewrites "wikipedia" to the target title when the cited title is a redirect.
// Pages are cached in WIKICACHE (shared by every writer), one raw wikitext file per title.
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const ROOT = path.join(__dirname, "..");
const CACHE = process.env.WIKICACHE || "/tmp/claude-0/s/966676747385/scratchpad/wikicache";
fs.mkdirSync(CACHE, { recursive: true });

const lot = process.argv[2];
const fix = process.argv.includes("--fix");
const file = path.join(ROOT, "candidates", `${lot}.json`);
const norm = (s) =>
  String(s).normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/œ/g, "oe").replace(/æ/g, "ae").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const cacheFile = (title) => path.join(CACHE, encodeURIComponent(title.replace(/ /g, "_")).slice(0, 180) + ".txt");
const sleep = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

/** Raw wikitext of a title: "" when the page does not exist. */
function fetchRaw(title) {
  const f = cacheFile(title);
  if (fs.existsSync(f)) return fs.readFileSync(f, "utf8");
  const url = `https://fr.wikipedia.org/w/index.php?title=${encodeURIComponent(title.replace(/ /g, "_"))}&action=raw`;
  for (let attempt = 0; attempt < 8; attempt++) {
    sleep(400 + Math.floor(Math.random() * 600));
    let out;
    try {
      out = execFileSync("curl", ["-sS", "-m", "40", "-A", "Serendip-question-check/1.0 (personal quiz app)", "-w", "\n%{http_code}", url], {
        encoding: "utf8",
        maxBuffer: 64 * 1024 * 1024,
      });
    } catch {
      sleep(5000);
      continue;
    }
    const cut = out.lastIndexOf("\n");
    const code = out.slice(cut + 1).trim();
    const body = out.slice(0, cut);
    if (code === "200") {
      fs.writeFileSync(f, body);
      return body;
    }
    if (code === "404") {
      fs.writeFileSync(f, "");
      return "";
    }
    // 429 or a server error: wait and retry.
    sleep(15000 + attempt * 10000 + Math.floor(Math.random() * 5000));
  }
  throw new Error(`Wikipédia ne répond pas pour « ${title} » : relancez plus tard`);
}

const redirectTarget = (text) => {
  const m = text.match(/^\s*#\s*(?:REDIRECTION|REDIRECT)\s*:?\s*\[\[([^\]|#]+)/i);
  return m ? m[1].trim().replace(/_/g, " ") : undefined;
};
const isDisambiguation = (text) => /\{\{\s*(homonymie|homonymes|titres homonymes|paronymie|patronyme|toponyme|page d'homonymie|sigle\b)/i.test(text.slice(0, 4000)) || /\{\{\s*homonymie\s*\}\}/i.test(text);

const d = JSON.parse(fs.readFileSync(file, "utf8"));
let bad = 0;
let fixed = 0;
for (const q of d.questions) {
  let title = String(q.wikipedia ?? "").trim();
  if (!title) {
    bad++;
    console.log(`ERREUR  ${q.id} : pas d'article cité`);
    continue;
  }
  let text = fetchRaw(title);
  const target = redirectTarget(text);
  if (target) {
    if (fix) {
      q.wikipedia = target;
      title = target;
      text = fetchRaw(target);
      fixed++;
    } else {
      bad++;
      console.log(`ERREUR  ${q.id} : « ${title} » est une redirection vers « ${target} » (--fix pour corriger)`);
      continue;
    }
  }
  if (!text) {
    bad++;
    console.log(`ERREUR  ${q.id} : l'article « ${title} » n'existe pas`);
    continue;
  }
  if (isDisambiguation(text)) {
    bad++;
    console.log(`ERREUR  ${q.id} : « ${title} » est une page d'homonymie : citez l'article précis`);
    continue;
  }
  const hay = ` ${norm(text)} `;
  const found = [q.answer, ...(q.accept ?? [])].some((a) => hay.includes(` ${norm(a)} `));
  if (!found) {
    bad++;
    console.log(`ERREUR  ${q.id} : la réponse « ${q.answer} » ne figure pas dans l'article « ${title} » (${cacheFile(title)})`);
  }
}
if (fix && fixed) fs.writeFileSync(file, JSON.stringify(d, null, 2) + "\n");
console.log(`${bad ? `ERREURS ${bad}` : "OK"} — ${d.questions.length} questions vérifiées${fixed ? `, ${fixed} titres corrigés` : ""}. Cache : ${CACHE}`);
process.exit(bad ? 1 : 0);
