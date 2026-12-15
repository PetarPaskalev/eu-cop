import { request } from "undici";

export const messagebird = {
  async send(msg: { originator: string; recipient: string; body: string; reference: string }) {
    await request("https://rest.messagebird.com/messages", {
      method: "POST",
      headers: { authorization: `AccessKey ${process.env.MESSAGEBIRD_KEY}`, "content-type": "application/json" },
      body: JSON.stringify({ originator: msg.originator, recipients: [msg.recipient], body: msg.body, reference: msg.reference }),
    });
  },
};
