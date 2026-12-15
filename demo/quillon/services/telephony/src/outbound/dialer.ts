// Outbound reminder calls placed by Lena for overdue Pay Later instalments.
import { flag } from "@quillon/flags";
import { sql } from "@quillon/db";
import { t } from "@quillon/i18n";
import { sip } from "../sip/client";
import { startRealtimeSession } from "../realtime/session";

export async function dialReminder(instalmentId: string): Promise<void> {
  if (!flag("care.lena.outboundReminders")) return;
  const [row] = await sql<{ customer_id: string; phone_e164: string; locale: string; first_name: string; amount_eur: number; attempts: number }>`
    select i.customer_id, p.phone_e164, p.locale, p.first_name, i.amount_eur, coalesce(r.attempts, 0) as attempts
      from instalments i join profiles p on p.id = i.customer_id
      left join reminder_attempts r on r.instalment_id = i.id
     where i.id = ${instalmentId} and i.status = 'overdue'`;
  if (!row || row.attempts >= 3) return;

  const call = await sip.dial({ to: row.phone_e164, callerId: "quillon-care", recording: true });
  await sql`insert into reminder_attempts (instalment_id, attempts) values (${instalmentId}, 1)
            on conflict (instalment_id) do update set attempts = reminder_attempts.attempts + 1`;

  if (!call.answered) return; // voicemail/drop.ts picks up unanswered attempt #2

  await startRealtimeSession(call, {
    agent: "concierge-voice",
    voice: "lena-v3",
    locale: row.locale,
    // First utterance is spoken before the model takes over, so the opening is always on-script.
    opening: t(row.locale, "voice.greeting.outbound", { firstName: row.first_name }),
    context: { reason: "payment_reminder", amountEur: row.amount_eur, instalmentId },
  });
}
