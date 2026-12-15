import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";

const AGENTS_DIR = process.env.AGENTS_DIR ?? "/srv/agents";
const cache = new Map<string, any>();

// "growth/outreach" -> agents/growth/policies/outreach.yaml
export async function readPolicy(ref: string): Promise<any> {
  if (!cache.has(ref)) {
    const [agent, name] = ref.split("/");
    cache.set(ref, parse(readFileSync(join(AGENTS_DIR, agent, "policies", `${name}.yaml`), "utf8")));
  }
  return cache.get(ref);
}
