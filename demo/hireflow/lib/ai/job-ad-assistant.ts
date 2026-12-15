import { mistral, MISTRAL_SMALL_MODEL } from "./providers";

/**
 * "Improve wording" in the job-ad editor. The recruiter writes the ad; this
 * returns a lightly edited version (clarity, grammar, inclusive wording) and a
 * list of the changes. The recruiter accepts or rejects each change in the
 * editor before publishing. It does not add requirements, benefits or facts.
 */

const SYSTEM = `You are an editor for job advertisements.
Improve clarity, grammar and tone, and replace gendered or exclusionary wording
(e.g. "rockstar", "young and dynamic", "native speaker") with neutral alternatives.
Keep the meaning, structure and all facts exactly as written. Do not add new
requirements, benefits, salary information or claims. Keep the original language.
Return JSON: {"text": string, "changes": [{"from": string, "to": string, "reason": string}]}`;

export type WordingSuggestion = {
  text: string;
  changes: { from: string; to: string; reason: string }[];
};

export async function improveJobAdWording(draft: string): Promise<WordingSuggestion> {
  const res = await mistral.chat.complete({
    model: MISTRAL_SMALL_MODEL,
    temperature: 0.2,
    responseFormat: { type: "json_object" },
    messages: [
      { role: "system", content: SYSTEM },
      { role: "user", content: draft },
    ],
  });
  const content = res.choices?.[0]?.message?.content;
  const parsed = JSON.parse(typeof content === "string" ? content : "{}") as Partial<WordingSuggestion>;
  return { text: parsed.text ?? draft, changes: parsed.changes ?? [] };
}
