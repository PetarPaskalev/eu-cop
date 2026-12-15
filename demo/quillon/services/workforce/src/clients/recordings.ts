import { storage } from "@quillon/documents-client";
import { decodeWavStereo } from "@quillon/audio-utils";

export const recordings = {
  async stereoPcm(callId: string, opts: { sampleRate: number }): Promise<[Int16Array, Int16Array]> {
    const wav = await storage.get("quillon-care-audio", `recordings/${callId}.wav`);
    return decodeWavStereo(wav, opts.sampleRate);
  },
};
