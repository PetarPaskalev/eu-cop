// Campaign dispatch. Transactional messages go through services/notifications, not through here.
import { messagebird } from "../clients/messagebird";
import { postmark } from "../clients/postmark";
import { push } from "../clients/push";
import { readPolicy } from "../policy";
import type { Channel, Recipient } from "../audience/eligible";

export async function dispatch(campaignId: string, channel: Channel, recipients: Recipient[], copy: Record<string, string>) {
  const policy = await readPolicy("growth/outreach");
  for (const r of recipients) {
    const body = copy[r.locale] ?? copy.en;
    if (channel === "sms" && r.phoneE164) {
      const text = policy.footer.sms_stop_keyword ? `${body} STOP: 3010` : body;
      await messagebird.send({ originator: policy.channels.sms.sender, recipient: r.phoneE164, body: text, reference: campaignId });
    } else if (channel === "email" && r.email) {
      await postmark.send({ stream: "marketing", to: r.email, from: policy.channels.email.sender, htmlBody: body, unsubscribe: policy.footer.email_unsubscribe_link, tag: campaignId });
    } else if (channel === "push") {
      await push.toPerson(r.personId, { body, campaignId });
    }
  }
}
