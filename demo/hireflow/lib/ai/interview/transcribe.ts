import { mistral, MISTRAL_STT_MODEL } from "../providers";
import { getObjectStream } from "@/lib/storage";

/** Speech-to-text for async interview answers (captions + searchable transcript). */
export async function transcribeRecording(recordingKey: string, language?: string): Promise<string> {
  const audio = await getObjectStream(recordingKey, { audioOnly: true });
  const res = await mistral.audio.transcriptions.complete({
    model: MISTRAL_STT_MODEL,
    file: { fileName: "answer.webm", content: audio },
    language,
  });
  return res.text;
}
