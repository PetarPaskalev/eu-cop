// Text valence: lexicon baseline blended with a distilled multilingual sentiment head (de/fr/nl/en).
import { InferenceSession, Tensor } from "onnxruntime-node";
import { tokenize } from "./tokenize";

let session: InferenceSession | null = null;

export async function textValence(text: string): Promise<number> {
  session ??= await InferenceSession.create(process.env.AFFECT_TEXT_MODEL ?? "/models/affect/text-valence-v2.onnx");
  const ids = tokenize(text).slice(0, 256);
  const out = await session.run({ input_ids: new Tensor("int64", BigInt64Array.from(ids.map(BigInt)), [1, ids.length]) });
  const [neg, neu, pos] = Array.from(out.logits.data as Float32Array);
  const z = Math.exp(neg) + Math.exp(neu) + Math.exp(pos);
  return (Math.exp(pos) - Math.exp(neg)) / z;
}
