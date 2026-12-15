// Invoice understanding for Care+ claims (dental + optician). OCR, then an LLM pass that maps free text
// to fee-schedule codes (GOZ/GOÄ in DE, NZa in NL) and to ICD-10 diagnoses.
import { ocr } from "@quillon/documents-client";
import { complete } from "@quillon/llm";

export interface TreatmentLine {
  code: string;
  schedule: "GOZ" | "GOÄ" | "NZa" | "OPT";
  description: string;
  tooth?: string;
  amountEur: number;
  date: string;
}

export interface Diagnosis {
  icd10: string;        // e.g. K02.1 caries of dentine, H52.1 myopia, K05.3 chronic periodontitis
  label: string;
  confidence: number;
}

export interface InvoiceExtraction {
  practitioner: string;
  patientName: string;
  patientDateOfBirth: string | null;
  lines: TreatmentLine[];
  diagnoses: Diagnosis[];
  totalEur: number;
}

const PROMPT = `Extract every treatment line and every diagnosis from this invoice.
Map diagnoses to ICD-10 codes even when the invoice only describes them in words
(e.g. "Parodontitis" -> K05.3, "Zahnfleischentzündung" -> K05.1, "Kurzsichtigkeit" -> H52.1).
Return JSON {practitioner, patientName, patientDateOfBirth, lines[], diagnoses[], totalEur}.`;

export async function extractInvoice(objectKey: string): Promise<InvoiceExtraction> {
  const text = await ocr(objectKey, { languages: ["deu", "nld", "eng"] });
  const out = await complete({ agent: "adjuster", system: PROMPT, messages: [{ role: "user", content: text }], json: true });
  return JSON.parse(out.text) as InvoiceExtraction;
}
