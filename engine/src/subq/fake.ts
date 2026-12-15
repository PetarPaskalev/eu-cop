// Offline gateway for tests and demos without network: answers stage 1 with the fixture's profile and stage 2 /
// repair with its findings. Selected with EUCOP_FAKE_GATEWAY=<json file>.
import { readFileSync } from "node:fs";
import type { Gateway, StructuredCall, StructuredResult } from "./gateway.ts";

export function createFakeGateway(file: string): Gateway {
  const data = JSON.parse(readFileSync(file, "utf8")) as { profile: unknown; findings: unknown[] };
  return {
    modelId: "fake-gateway",
    async structured<T>(c: StructuredCall<T>): Promise<StructuredResult<T>> {
      const object = (c.name === "stage1" ? data.profile : { findings: data.findings }) as T;
      return { object, usage: { prompt_tokens: c.estTokens, cached_tokens: 0, completion_tokens: 0, reasoning_tokens: 0 }, finishReason: "stop", latency_ms: 0, ttft_ms: 0 };
    },
    chatModel(): never {
      throw new Error("fake gateway has no chat model");
    },
  };
}
