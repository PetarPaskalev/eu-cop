import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";
import { complete } from "@quillon/llm";
import type { Snapshot } from "../features/assemble";

const AGENT_DIR = process.env.AGENTS_DIR ?? "/srv/agents/credit-copilot";
const policy = parse(readFileSync(join(AGENT_DIR, "policies/limit-policy.yaml"), "utf8"));
const system = readFileSync(join(AGENT_DIR, "prompts/system.md"), "utf8");

export interface CopilotDecision {
  limitEur: number;
  reasonCodes: string[];
  confidence: number;
}

export async function runCreditCopilot(input: { snapshot: Snapshot; pd: number; basketEur?: number; trigger: string }): Promise<CopilotDecision> {
  const band = policy.bands.find((b: { max_pd: number }) => input.pd <= b.max_pd);
  const out = await complete({
    agent: "credit-copilot",
    system,
    messages: [{ role: "user", content: JSON.stringify({ ...input, startBand: band, policy: policy.decision }) }],
    json: true,
  });
  const parsed = JSON.parse(out.text) as { limit_eur: number; reason_codes: string[]; confidence: number };
  const capped = Math.min(Math.max(0, parsed.limit_eur), policy.decision.max_limit_eur);
  return { limitEur: Math.round(capped / policy.decision.step_eur) * policy.decision.step_eur, reasonCodes: parsed.reason_codes, confidence: parsed.confidence };
}
