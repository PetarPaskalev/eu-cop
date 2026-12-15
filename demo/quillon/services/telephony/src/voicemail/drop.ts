// Voicemail drop: after the 2nd unanswered reminder call we leave a pre-rendered message in Lena's voice.
import { flag } from "@quillon/flags";
import { synthesize } from "@quillon/speech";
import { storage } from "@quillon/documents-client";
import { t } from "@quillon/i18n";
import type { Locale } from "@quillon/config";
import { sip } from "../sip/client";

export async function dropVoicemail(opts: { callId: string; locale: Locale; firstName: string; amountEur: number }) {
  if (!flag("care.lena.voicemailDrop")) return;
  const text = t(opts.locale, "voice.voicemail.reminder", { firstName: opts.firstName, amount: opts.amountEur.toFixed(2) });
  const audio = await synthesize(text, { locale: opts.locale, format: "mp3_44k", breaths: true });
  const key = `voicemail/${opts.callId}.mp3`;
  await storage.put("quillon-care-audio", key, audio, { contentType: "audio/mpeg" });
  await sip.playToVoicemail(opts.callId, audio);
}
