import { request } from "undici";
import { providerFor } from "@quillon/llm";

export async function embed(texts: string[]): Promise<number[][]> {
  const p = providerFor("northwind");
  const res = await request(`${p.baseUrl}/embeddings`, {
    method: "POST",
    headers: { authorization: `Bearer ${process.env[p.apiKeyEnv]}`, "content-type": "application/json" },
    body: JSON.stringify({ model: "nw-embed-3", input: texts }),
  });
  const body = (await res.body.json()) as { data: Array<{ embedding: number[] }> };
  return body.data.map((d) => d.embedding);
}
