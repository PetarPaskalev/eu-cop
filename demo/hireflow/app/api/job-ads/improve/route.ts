import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { improveJobAdWording } from "@/lib/ai/job-ad-assistant";

const Body = z.object({ text: z.string().min(20).max(12_000) });

export async function POST(req: Request) {
  await requireUser();
  const { text } = Body.parse(await req.json());
  return NextResponse.json(await improveJobAdWording(text));
}
