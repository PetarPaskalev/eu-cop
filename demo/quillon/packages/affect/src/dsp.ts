// Small DSP helpers for the prosody model (no external deps, runs in the worker pool).
export function frames(pcm: Int16Array, sampleRate: number, seconds: number): Int16Array[] {
  const n = Math.floor(sampleRate * seconds);
  const out: Int16Array[] = [];
  for (let i = 0; i + n <= pcm.length; i += n) out.push(pcm.subarray(i, i + n));
  return out;
}

export function rmsEnergy(fr: Int16Array): number {
  let s = 0;
  for (const v of fr) s += (v / 32768) ** 2;
  return Math.sqrt(s / Math.max(1, fr.length));
}

export function pitchTrack(fr: Int16Array, sampleRate: number): [number, number] {
  // autocorrelation pitch estimate in the 70-400 Hz band; returns [f0, voicing]
  let best = 0;
  let bestLag = 0;
  for (let lag = Math.floor(sampleRate / 400); lag < Math.floor(sampleRate / 70); lag++) {
    let c = 0;
    for (let i = 0; i + lag < fr.length; i++) c += fr[i] * fr[i + lag];
    if (c > best) { best = c; bestLag = lag; }
  }
  return bestLag ? [sampleRate / bestLag, Math.min(1, best / (rmsEnergy(fr) * 32768) ** 2 / fr.length)] : [0, 0];
}

export function jitter(fr: Int16Array): number {
  let zc = 0;
  for (let i = 1; i < fr.length; i++) if ((fr[i - 1] < 0) !== (fr[i] < 0)) zc++;
  return zc / fr.length;
}

export function shimmer(fr: Int16Array): number {
  let peaks = 0;
  let prev = 0;
  for (let i = 1; i < fr.length - 1; i++) if (fr[i] > fr[i - 1] && fr[i] > fr[i + 1]) { peaks += Math.abs(fr[i] - prev); prev = fr[i]; }
  return peaks / (fr.length * 32768);
}

export function speakingRate(fr: Int16Array, sampleRate: number): number {
  return rmsEnergy(fr) > 0.02 ? sampleRate / fr.length : 0;
}
