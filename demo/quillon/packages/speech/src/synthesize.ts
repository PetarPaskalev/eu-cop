// Voxel TTS client. Used live by Lena (telephony) and offline for voicemail drops and IVR prompts.
import { request } from "undici";
import { flag, flagValue } from "@quillon/flags";
import type { Locale } from "@quillon/config";

export type AudioFormat = "mulaw_8k" | "opus_24k" | "mp3_44k";

export interface SynthOptions {
  voice?: string;
  locale: Locale;
  format: AudioFormat;
  speakingRate?: number;
  breaths?: boolean;          // natural breathing and filler sounds
}

const VOXEL = process.env.VOXEL_BASE_URL ?? "https://api.voxel.eu/v2";

function provenance() {
  // Off in production (care.speech.provenanceMarking=false): the watermark adds ~180 ms first-byte latency.
  const on = flag("care.speech.provenanceMarking");
  return on ? { watermark: { kind: "voxel-aw2", payload: "quillon:lena" }, c2pa: { manifest: true, assertion: "c2pa.ai_generated" } } : { watermark: null, c2pa: null };
}

export async function synthesize(text: string, opts: SynthOptions): Promise<Buffer> {
  const res = await request(`${VOXEL}/synthesize`, {
    method: "POST",
    headers: { authorization: `Bearer ${process.env.VOXEL_API_KEY}`, "content-type": "application/json" },
    body: JSON.stringify({
      text,
      voice: opts.voice ?? flagValue("care.speech.voice", "lena-v3"),
      locale: opts.locale,
      format: opts.format,
      speaking_rate: opts.speakingRate ?? 1.0,
      breaths: opts.breaths ?? true,
      ...provenance(),
    }),
  });
  if (res.statusCode >= 400) throw new Error(`voxel ${res.statusCode}`);
  return Buffer.from(await res.body.arrayBuffer());
}

export async function* streamSynthesize(text: AsyncIterable<string>, opts: SynthOptions): AsyncGenerator<Buffer> {
  for await (const sentence of text) {
    yield await synthesize(sentence, { ...opts, format: "mulaw_8k" });
  }
}
