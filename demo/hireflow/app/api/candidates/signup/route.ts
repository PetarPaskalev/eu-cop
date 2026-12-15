import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { signIn } from "@/lib/auth";
import { slugHandle } from "@/lib/handles";

const Body = z.object({
  email: z.email(),
  firstName: z.string().min(1).max(80),
  lastName: z.string().min(1).max(80),
  country: z.string().length(2).or(z.literal("Other")),
  locale: z.enum(["en", "nl", "bg"]).default("en"),
  adult: z.literal("on"),
  privacy: z.literal("on"),
});

export async function POST(req: Request) {
  const parsed = Body.safeParse(Object.fromEntries(await req.formData()));
  if (!parsed.success) return NextResponse.json({ error: "invalid" }, { status: 400 });
  const b = parsed.data;

  const user = await db.user.upsert({
    where: { email: b.email },
    update: {},
    create: {
      email: b.email,
      name: `${b.firstName} ${b.lastName}`,
      locale: b.locale,
      role: "CANDIDATE",
      candidate: {
        create: {
          handle: await slugHandle(b.firstName, b.lastName),
          firstName: b.firstName,
          lastName: b.lastName,
          country: b.country === "Other" ? "XX" : b.country,
          consentBasis: "contract",
        },
      },
    },
  });

  await signIn("resend", { email: user.email, redirect: false });
  return NextResponse.redirect(new URL("/signup?check-email=1", req.url), 303);
}
