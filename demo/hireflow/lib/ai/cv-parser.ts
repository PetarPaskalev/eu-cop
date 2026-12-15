import { z } from "zod";
import { lexiq, LEXIQ_EXTRACT_MODEL } from "./providers";

export const ParsedCv = z.object({
  fullName: z.string().nullable(),
  email: z.string().nullable(),
  phone: z.string().nullable(),
  location: z.string().nullable(),
  skills: z.array(z.string()),
  languages: z.array(z.object({ name: z.string(), level: z.string().nullable() })),
  education: z.array(z.object({ degree: z.string(), institution: z.string(), endYear: z.number().nullable() })),
  experience: z.array(
    z.object({
      title: z.string(),
      employer: z.string(),
      startYear: z.number(),
      endYear: z.number().nullable(),
      summary: z.string().nullable(),
    }),
  ),
});
export type ParsedCv = z.infer<typeof ParsedCv>;

const SYSTEM = `You extract structured data from CVs. Return JSON matching the schema exactly.
Do not invent data. Use null when a field is missing.`;

/**
 * Sends the full CV text to Lexiq for structured extraction. We send the raw text
 * (not a redacted version) because redaction broke employer/title detection in v1.
 */
export async function parseCv(cvText: string): Promise<ParsedCv> {
  const res = await lexiq.chat.completions.create({
    model: LEXIQ_EXTRACT_MODEL,
    temperature: 0,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: SYSTEM },
      { role: "user", content: cvText },
    ],
  });
  const raw = res.choices[0]?.message?.content ?? "{}";
  return ParsedCv.parse(JSON.parse(raw));
}
