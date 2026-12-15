import { Resend } from "resend";

const resend = new Resend(process.env.AUTH_RESEND_KEY);

export async function sendEmail(msg: { to: string; subject: string; html: string; replyTo?: string }) {
  if (process.env.NODE_ENV !== "production") {
    console.info("[email:dev]", msg.to, msg.subject);
    return;
  }
  await resend.emails.send({
    from: "HireFlow <no-reply@hireflow.eu>",
    to: msg.to,
    subject: msg.subject,
    html: msg.html,
    replyTo: msg.replyTo,
  });
}
