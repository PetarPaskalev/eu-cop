import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { auth } from "@/lib/auth";
import { mistral, MISTRAL_CHAT_MODEL } from "@/lib/ai/providers";
import { systemPrompt } from "@/lib/ai/assistant/prompt";

const Body = z.object({
  locale: z.string().default("en"),
  messages: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(4000) })).max(40),
});

export async function POST(req: Request) {
  const session = await auth();
  const { locale, messages } = Body.parse(await req.json());
  const profile = session?.user?.id
    ? await db.candidateProfile.findUnique({ where: { userId: session.user.id } })
    : null;

  const res = await mistral.chat.complete({
    model: MISTRAL_CHAT_MODEL,
    temperature: 0.6,
    messages: [
      { role: "system", content: systemPrompt({ locale, firstName: profile?.firstName, isPremium: !!profile?.premiumUntil }) },
      ...messages,
    ],
  });
  const reply = String(res.choices?.[0]?.message?.content ?? "");

  if (session?.user?.id) {
    const last = messages[messages.length - 1];
    await db.assistantMessage.createMany({
      data: [
        { userId: session.user.id, role: "user", content: last.content },
        { userId: session.user.id, role: "assistant", content: reply },
      ],
    });
  }
  return NextResponse.json({ reply });
}
