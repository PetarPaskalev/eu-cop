// SubQ publishes no tokenizer. Measured (research/02 appendix A): prompt_tokens ≈ o200k × 1.00–1.07 for code/English
// and × 1.11–1.29 for fr/bg/de/nl. We estimate conservatively.
import { countTokens } from "gpt-tokenizer/encoding/o200k_base";

export type Lang = "code" | "en" | "nl" | "de" | "bg" | "fr";

export const LANG_FACTOR: Record<Lang, number> = { code: 1.07, en: 1.07, nl: 1.3, de: 1.3, bg: 1.3, fr: 1.3 };

function o200k(text: string): number {
  try {
    return countTokens(text);
  } catch {
    return Math.ceil(text.length / 3.5); // text containing special-token strings
  }
}

export function estimateTokens(text: string, lang: Lang): number {
  if (!text) return 0;
  return Math.ceil(o200k(text) * LANG_FACTOR[lang]);
}

export function langOf(language: string): Lang {
  const l = language.toLowerCase().slice(0, 2);
  return (["nl", "de", "bg", "fr"] as const).find((x) => x === l) ?? "en";
}
