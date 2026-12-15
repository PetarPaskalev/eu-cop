// Checks that every relative Markdown link in README.md, docs/*.md and action/README.md resolves.
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { REPO_ROOT } from "../src/env.ts";

const files = ["README.md", "action/README.md", ...readdirSync(resolve(REPO_ROOT, "docs")).filter((f) => f.endsWith(".md")).map((f) => `docs/${f}`)];
let bad = 0;
for (const f of files) {
  const text = readFileSync(resolve(REPO_ROOT, f), "utf8");
  for (const m of text.matchAll(/\]\(([^)\s]+)\)/g)) {
    const target = m[1];
    if (/^(https?:|mailto:|#)/.test(target)) continue;
    const p = resolve(dirname(resolve(REPO_ROOT, f)), target.split("#")[0]);
    if (!existsSync(p)) { console.log(`${f}: broken link → ${target}`); bad++; }
  }
}
console.log(bad ? `${bad} broken link(s)` : `all relative links resolve (${files.length} files)`);
process.exit(bad ? 1 : 0);
