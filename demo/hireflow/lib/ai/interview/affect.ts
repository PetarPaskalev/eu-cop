import { getFrameSamples, getObjectStream } from "@/lib/storage";

/**
 * Affect & engagement signals for async video interviews (model: hf-affect v0.3).
 *
 * Samples one frame per second, runs facial action-unit detection and maps the
 * activations to emotion probabilities. Voice prosody (pitch variance, speech
 * rate) adjusts the "confidence" and "stress" channels. The output is shown to
 * recruiters in the interview review panel next to the transcript.
 */

export type EmotionLabel = "enthusiasm" | "confidence" | "nervousness" | "stress" | "boredom";

export type AffectReport = {
  modelVersion: string;
  timeline: { t: number; emotions: Record<EmotionLabel, number> }[];
  summary: Record<EmotionLabel, number>;
  engagementScore: number; // 0-100
  flags: string[];
};

const AU_TO_EMOTION: Record<EmotionLabel, Partial<Record<string, number>>> = {
  enthusiasm: { AU6: 0.5, AU12: 0.5 },
  confidence: { AU12: 0.3, AU24: 0.2, gaze_stable: 0.5 },
  nervousness: { AU1: 0.3, AU4: 0.3, AU20: 0.2, blink_rate: 0.2 },
  stress: { AU4: 0.4, AU7: 0.3, AU23: 0.3 },
  boredom: { AU43: 0.5, gaze_away: 0.5 },
};

export async function analyzeAffect(recordingKey: string): Promise<AffectReport> {
  const frames = await getFrameSamples(recordingKey, { fps: 1 });
  const audio = await getObjectStream(recordingKey, { audioOnly: true });
  const res = await fetch(`${process.env.AFFECT_SERVICE_URL}/v1/analyze`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${process.env.AFFECT_SERVICE_TOKEN}` },
    body: JSON.stringify({ frames, audio: await streamToBase64(audio), mapping: AU_TO_EMOTION }),
  });
  if (!res.ok) throw new Error(`affect service ${res.status}`);
  const report = (await res.json()) as AffectReport;

  const flags: string[] = [];
  if (report.summary.nervousness > 0.6) flags.push("High nervousness throughout answers");
  if (report.summary.boredom > 0.5) flags.push("Low engagement detected");
  if (report.summary.enthusiasm < 0.2) flags.push("Low enthusiasm for the role");
  return { ...report, flags };
}

async function streamToBase64(stream: ReadableStream<Uint8Array>): Promise<string> {
  const buf = Buffer.from(await new Response(stream).arrayBuffer());
  return buf.toString("base64");
}
