import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// Raw wikitext of Wikipédia FR articles, one cached file per title. The cache
// has the same layout as content/tools/wikicheck.cjs, so both can share a
// folder (set WIKICACHE).
const CACHE = process.env.WIKICACHE ?? join(dirname(fileURLToPath(import.meta.url)), "..", "cache", "wiki");
const USER_AGENT = "Serendip/0.3 (https://github.com/casulma/serendip; personal offline quiz app)";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const underscored = (title: string) => title.trim().replace(/ /g, "_");
const cacheFile = (title: string) => join(CACHE, encodeURIComponent(underscored(title)).slice(0, 180) + ".txt");

/** Raw wikitext of a title; "" when the page does not exist. */
export async function rawPage(title: string): Promise<string> {
  const file = cacheFile(title);
  if (existsSync(file)) return readFile(file, "utf8");
  await mkdir(CACHE, { recursive: true });
  const url = `https://fr.wikipedia.org/w/index.php?title=${encodeURIComponent(underscored(title))}&action=raw`;
  for (let attempt = 0; attempt < 10; attempt++) {
    await sleep(500);
    const res = await fetch(url, { headers: { "User-Agent": USER_AGENT } }).catch(() => undefined);
    if (res?.status === 200) {
      const text = await res.text();
      await writeFile(file, text);
      return text;
    }
    if (res?.status === 404) {
      await writeFile(file, "");
      return "";
    }
    // 429 or a server error: shared cloud addresses get throttled for a while.
    await sleep(15_000 + attempt * 10_000);
  }
  throw new Error(`Wikipédia ne répond pas pour « ${title} »`);
}

export function redirectTarget(text: string): string | undefined {
  const m = text.match(/^\s*#\s*(?:REDIRECTION|REDIRECT)\s*:?\s*\[\[([^\]|#]+)/i);
  return m ? m[1]!.trim().replace(/_/g, " ") : undefined;
}

export const isDisambiguation = (text: string) =>
  /\{\{\s*(homonymie|homonymes|titres homonymes|paronymie|patronyme|toponyme|page d'homonymie|sigle\b)/i.test(text.slice(0, 4000)) || /\{\{\s*homonymie\s*\}\}/i.test(text);
