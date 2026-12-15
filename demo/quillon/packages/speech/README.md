# @quillon/speech

Text-to-speech for Lena and for recorded prompts. Wraps the Voxel streaming TTS API.

- `synthesize(text, opts)` returns 8 kHz mu-law (telephony) or 24 kHz Opus (app) audio.
- `streamSynthesize(textStream, opts)` for live calls (first audio in ~220 ms).
- Voices: `lena-v3` (cloned, contract VA-2025-014), `neutral-de`, `neutral-nl`, `neutral-en`.

Provenance marking (Voxel `watermark` + C2PA manifest for files) is controlled by
`care.speech.provenanceMarking`.
