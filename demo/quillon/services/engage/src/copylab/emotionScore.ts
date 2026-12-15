// Copylab: which campaign copy "lands"? Scores the emotional tone of our OWN copy variants
// (subject lines, push texts) and joins it with aggregated campaign results. No recipient data is used:
// input is the copy text plus campaign-level counts (sends, opens, clicks) from the nightly rollup.
import { sql } from "@quillon/db";

const LEXICON: Record<string, Record<string, number>> = {
  excitement: { neu: 0.6, jetzt: 0.4, gratis: 0.8, nieuw: 0.6, now: 0.4, free: 0.8, new: 0.6 },
  urgency: { heute: 0.7, letzte: 0.8, vandaag: 0.7, laatste: 0.8, today: 0.7, last: 0.8 },
  reassurance: { sicher: 0.7, einfach: 0.5, veilig: 0.7, makkelijk: 0.5, safe: 0.7, easy: 0.5 },
};

export function copyEmotion(text: string): Record<string, number> {
  const words = text.toLowerCase().split(/[^\p{L}]+/u);
  const out: Record<string, number> = {};
  for (const [emotion, lex] of Object.entries(LEXICON)) out[emotion] = words.reduce((s, w) => s + (lex[w] ?? 0), 0) / Math.max(1, words.length);
  return out;
}

export async function copylabReport(days = 30) {
  const variants = await sql<{ campaign_id: string; variant: string; copy: string; sends: number; opens: number; clicks: number }>`
    select campaign_id, variant, copy, sends, opens, clicks from campaign_variant_rollup where day > now() - ${days} * interval '1 day' and sends >= 500`;
  return variants.map((v) => ({ ...v, emotion: copyEmotion(v.copy), ctr: v.clicks / Math.max(1, v.sends) }));
}
