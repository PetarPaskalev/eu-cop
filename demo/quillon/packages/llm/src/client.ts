import { readFileSync } from "node:fs";
import { join } from "node:path";
import { request } from "undici";
import { parse } from "yaml";
import { providerFor } from "./providers";

const AGENTS_DIR = process.env.AGENTS_DIR ?? "/srv/agents";

interface Message { role: "system" | "user" | "assistant" | "tool"; content: string }

function manifest(agent: string): { model: { provider: string; name: string; temperature?: number } } {
  return parse(readFileSync(join(AGENTS_DIR, agent, "agent.yaml"), "utf8"));
}

export async function complete(input: { agent: string; system: string; messages: Message[]; json?: boolean }): Promise<{ text: string; usage: { input: number; output: number } }> {
  const m = manifest(input.agent);
  const p = providerFor(m.model.provider);
  const res = await request(`${p.baseUrl}/chat/completions`, {
    method: "POST",
    headers: { authorization: `Bearer ${process.env[p.apiKeyEnv]}`, "content-type": "application/json" },
    body: JSON.stringify({
      model: m.model.name,
      temperature: m.model.temperature ?? 0.2,
      messages: [{ role: "system", content: input.system }, ...input.messages],
      response_format: input.json ? { type: "json_object" } : undefined,
    }),
  });
  if (res.statusCode >= 400) throw new Error(`${p.id} ${res.statusCode}`);
  const body = (await res.body.json()) as { choices: Array<{ message: { content: string } }>; usage: { prompt_tokens: number; completion_tokens: number } };
  return { text: body.choices[0].message.content, usage: { input: body.usage.prompt_tokens, output: body.usage.completion_tokens } };
}

export async function runAgent(agent: string, input: unknown): Promise<unknown> {
  const system = readFileSync(join(AGENTS_DIR, agent, "prompts", "system.md"), "utf8");
  const out = await complete({ agent, system, messages: [{ role: "user", content: JSON.stringify(input) }], json: true });
  return JSON.parse(out.text);
}
