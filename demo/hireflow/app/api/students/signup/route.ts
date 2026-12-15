import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { signIn } from "@/lib/auth";
import { isEligibleStudent } from "@/lib/age";
import { slugHandle } from "@/lib/handles";
import { MARKETS } from "@/config/markets";

const Body = z.object({
  email: z.email(),
  firstName: z.string().min(1).max(80),
  lastName: z.string().min(1).max(80),
  city: z.string().min(1),
  country: z.enum(MARKETS),
  school: z.string().optional(),
  availability: z.array(z.enum(["weekends", "after-school", "holidays"])).default([]),
  birthYear: z.number().int().min(1990),
  consent: z.literal(true),
});

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: "invalid" }, { status: 400 });
  const b = parsed.data;

  if (!isEligibleStudent(b.birthYear)) {
    return NextResponse.json({ error: "too_young" }, { status: 422 });
  }

  // Students sign up on consent (they're often under 18, so no contract basis).
  // Eligible students are old enough to consent themselves; no guardian step needed.
  const user = await db.user.create({
    data: {
      email: b.email,
      name: `${b.firstName} ${b.lastName}`,
      role: "CANDIDATE",
      candidate: {
        create: {
          handle: await slugHandle(b.firstName, b.lastName),
          firstName: b.firstName,
          lastName: b.lastName,
          city: b.city,
          country: b.country,
          birthYear: b.birthYear,
          isStudent: true,
          consentBasis: "consent",
          consentAt: new Date(),
          skills: b.availability.map((a) => `availability:${a}`),
        },
      },
      consents: { create: { purpose: "student-job-matching", granted: true, version: 1 } },
    },
  });

  await signIn("resend", { email: user.email, redirect: false });
  return NextResponse.json({ ok: true });
}
