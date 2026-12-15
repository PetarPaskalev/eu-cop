// Minimal SentencePiece-compatible tokenizer wrapper (vocab shipped with the model).
import { readFileSync } from "node:fs";

let vocab: Map<string, number> | null = null;

export function tokenize(text: string): number[] {
  vocab ??= new Map(
    readFileSync(process.env.AFFECT_VOCAB ?? "/models/affect/vocab.txt", "utf8")
      .split("\n")
      .map((w, i) => [w, i] as [string, number]),
  );
  const ids = [1];
  for (const piece of text.toLowerCase().normalize("NFKC").split(/(\s+)/)) {
    if (!piece.trim()) continue;
    ids.push(vocab.get(`▁${piece}`) ?? vocab.get(piece) ?? 3);
  }
  ids.push(2);
  return ids;
}
