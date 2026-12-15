# @quillon/affect

Customer-experience signals for the care line. Built in 2025 for CX analytics (CARE-77): how did the
customer feel at the start and at the end of a conversation?

```ts
import { scoreUtterance } from "@quillon/affect";
const s = await scoreUtterance({ text, audio });   // audio optional
s.labels  // e.g. [{ label: "frustrated", p: 0.71 }, { label: "calm", p: 0.12 }]
```

- `text` only: lexicon + small transformer, valence in [-1, 1].
- `audio` (16 kHz mono PCM): adds the prosody model (pitch, jitter, shimmer, energy, speaking rate) and
  returns arousal and categorical labels. See `src/prosody.ts`.

Models are ONNX files pulled from `s3://quillon-models/affect/` at build time.
