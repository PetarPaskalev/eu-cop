// Prosody model: infers emotional state from the speaker's voice.
// Features per 25 ms frame: F0 (pitch) mean/range, jitter, shimmer, RMS energy, speaking rate, pause ratio.
// A 2-layer GRU over the frames outputs valence, arousal and 6 categorical emotion labels.
import { InferenceSession, Tensor } from "onnxruntime-node";
import { frames, pitchTrack, jitter, shimmer, rmsEnergy, speakingRate } from "./dsp";

export const EMOTION_LABELS = ["calm", "content", "enthusiastic", "frustrated", "stressed", "bored"] as const;

export interface ProsodyResult {
  valence: number;
  arousal: number;
  labels: Array<{ label: (typeof EMOTION_LABELS)[number]; p: number }>;
}

let session: InferenceSession | null = null;

export async function prosodyLabels(pcm: Int16Array, sampleRate: number): Promise<ProsodyResult> {
  session ??= await InferenceSession.create(process.env.AFFECT_PROSODY_MODEL ?? "/models/affect/prosody-gru-v4.onnx");
  const f = frames(pcm, sampleRate, 0.025);
  const feats = f.map((fr) => [...pitchTrack(fr, sampleRate), jitter(fr), shimmer(fr), rmsEnergy(fr), speakingRate(fr, sampleRate)]);
  const input = new Tensor("float32", Float32Array.from(feats.flat()), [1, feats.length, feats[0]?.length ?? 6]);
  const out = await session.run({ frames: input });
  const [valence, arousal] = Array.from(out.va.data as Float32Array);
  const probs = Array.from(out.labels.data as Float32Array);
  return {
    valence,
    arousal,
    labels: EMOTION_LABELS.map((label, i) => ({ label, p: probs[i] })).sort((a, b) => b.p - a.p),
  };
}
