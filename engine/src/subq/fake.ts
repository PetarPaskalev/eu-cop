// Offline gateway for tests, UI work and filming without SubQ spend. EUCOP_FAKE_GATEWAY=<fixture.json> selects it;
// EUCOP_FAKE_DELAY_MS slows each call so progress screens are visible. Its chat model answers with one sentence and
// proposes one profile override (an approval card).
import { readFileSync } from "node:fs";
import { simulateReadableStream, type LanguageModel } from "ai";
import { MockLanguageModelV4 } from "ai/test";
import type { Gateway, StructuredCall, StructuredResult } from "./gateway.ts";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const delay = () => Number(process.env.EUCOP_FAKE_DELAY_MS ?? 0);

function fakeChatModel(): LanguageModel {
  let step = 0;
  const usage = { inputTokens: { total: 1000, noCache: 100, cacheRead: 900, cacheWrite: undefined }, outputTokens: { total: 30, text: 30, reasoning: undefined } };
  return new MockLanguageModelV4({
    doStream: async () => {
      await sleep(Math.min(delay(), 2000));
      const first = step++ === 0;
      const chunks = first
        ? [
            { type: "text-start", id: "t0" },
            { type: "text-delta", id: "t0", delta: "You're talking to EU Cop, an AI system (fake gateway, offline mode). Not legal advice. " },
            { type: "text-end", id: "t0" },
            { type: "tool-call", toolCallId: "call-1", toolName: "propose_override", input: JSON.stringify({ field: "jurisdictions.BG", to: "false", note: "user says Bulgaria is not served", title: "Remove Bulgaria from the profile?" }) },
            { type: "finish", finishReason: { unified: "tool-calls", raw: undefined }, logprobs: undefined, usage },
          ]
        : [
            { type: "text-start", id: "t1" },
            { type: "text-delta", id: "t1", delta: "If you approve, EU Cop re-checks the findings without Bulgarian law (stage 2 only, cached context)." },
            { type: "text-end", id: "t1" },
            { type: "finish", finishReason: { unified: "stop", raw: undefined }, logprobs: undefined, usage },
          ];
      return { stream: simulateReadableStream({ chunks: chunks as never, chunkDelayInMs: 20 }) };
    },
  }) as unknown as LanguageModel;
}

export function createFakeGateway(file: string): Gateway {
  const data = JSON.parse(readFileSync(file, "utf8")) as { profile: unknown; findings: unknown[] };
  return {
    modelId: "fake-gateway",
    async structured<T>(c: StructuredCall<T>): Promise<StructuredResult<T>> {
      if (delay()) await sleep(delay());
      const object = (
        c.name === "stage1" ? data.profile
        : c.name === "rag-queries" ? { queries: ["age consent", "locale country", "subscription price"] }
        : { findings: data.findings }
      ) as T;
      return { object, usage: { prompt_tokens: c.estTokens, cached_tokens: 0, completion_tokens: 0, reasoning_tokens: 0 }, finishReason: "stop", latency_ms: delay(), ttft_ms: 0 };
    },
    chatModel: () => fakeChatModel(),
  };
}
