// Okapi BM25 with Unicode-aware tokenisation (works for nl/bg/de/fr text). No stemming, no embeddings.
export interface Chunk {
  id: string;
  kind: "code" | "law";
  ref: string;
  text: string;
  tokens: number;
}

const tokenize = (s: string): string[] => (s.toLowerCase().normalize("NFC").match(/\p{L}+|\p{N}+/gu) ?? []);

export class BM25 {
  private docs: Array<{ chunk: Chunk; tf: Map<string, number>; len: number }>;
  private df = new Map<string, number>();
  private avgLen: number;
  private readonly k1 = 1.5;
  private readonly b = 0.75;

  constructor(chunks: Chunk[]) {
    this.docs = chunks.map((chunk) => {
      const tf = new Map<string, number>();
      const toks = tokenize(chunk.text);
      for (const t of toks) tf.set(t, (tf.get(t) ?? 0) + 1);
      for (const t of tf.keys()) this.df.set(t, (this.df.get(t) ?? 0) + 1);
      return { chunk, tf, len: toks.length };
    });
    this.avgLen = this.docs.reduce((s, d) => s + d.len, 0) / Math.max(1, this.docs.length);
  }

  search(query: string, k: number): Chunk[] {
    const q = [...new Set(tokenize(query))];
    const N = this.docs.length;
    const scored = this.docs.map((d) => {
      let s = 0;
      for (const t of q) {
        const f = d.tf.get(t);
        if (!f) continue;
        const df = this.df.get(t) ?? 0;
        const idf = Math.log(1 + (N - df + 0.5) / (df + 0.5));
        s += idf * ((f * (this.k1 + 1)) / (f + this.k1 * (1 - this.b + (this.b * d.len) / this.avgLen)));
      }
      return { chunk: d.chunk, s };
    });
    return scored.filter((x) => x.s > 0).sort((a, b) => b.s - a.s).slice(0, k).map((x) => x.chunk);
  }
}
