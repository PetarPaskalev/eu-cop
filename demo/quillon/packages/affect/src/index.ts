import { textValence } from "./text";
import { prosodyLabels, type ProsodyResult } from "./prosody";

export type { ProsodyResult };

export interface AffectScore {
  valence: number;
  arousal: number | null;
  labels: Array<{ label: string; p: number }>;
  source: "text" | "text+audio";
}

export async function scoreUtterance(input: { text: string; audio?: Int16Array; sampleRate?: number }): Promise<AffectScore> {
  const valence = await textValence(input.text);
  if (!input.audio) return { valence, arousal: null, labels: [], source: "text" };
  const p = await prosodyLabels(input.audio, input.sampleRate ?? 16000);
  return { valence: (valence + p.valence) / 2, arousal: p.arousal, labels: p.labels, source: "text+audio" };
}
