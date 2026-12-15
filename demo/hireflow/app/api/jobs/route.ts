import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";

const Body = z.object({
  title: z.string().min(2),
  location: z.string().min(2),
  description: z.string().min(20),
  isStudentJob: z.boolean().default(false),
  requirements: z.object({ skills: z.array(z.string()), minYears: z.number().min(0), languages: z.array(z.string()) }),
});

export async function POST(req: Request) {
  const user = await requireUser();
  const member = await db.companyMember.findFirstOrThrow({ where: { userId: user.id } });
  const b = Body.parse(await req.json());
  const job = await db.job.create({ data: { ...b, companyId: member.companyId } });
  return NextResponse.json({ id: job.id }, { status: 201 });
}
