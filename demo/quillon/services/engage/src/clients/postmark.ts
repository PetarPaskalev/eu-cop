import { request } from "undici";

export const postmark = {
  async send(m: { stream: "marketing" | "outbound"; to: string; from: string; htmlBody: string; unsubscribe: boolean; tag: string }) {
    await request("https://api.postmarkapp.com/email", {
      method: "POST",
      headers: { "x-postmark-server-token": process.env.POSTMARK_TOKEN ?? "", "content-type": "application/json" },
      body: JSON.stringify({ From: m.from, To: m.to, HtmlBody: m.htmlBody, MessageStream: m.stream, Tag: m.tag, Headers: m.unsubscribe ? [{ Name: "List-Unsubscribe-Post", Value: "List-Unsubscribe=One-Click" }] : [] }),
    });
  },
};
