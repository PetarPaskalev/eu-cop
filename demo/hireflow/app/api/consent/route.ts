import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { z } from "zod";
import { db } from "@/lib/db";
import { auth } from "@/lib/auth";
import { consentConfig } from "@/config/consent";

const Body = z.object({ analytics: z.boolean(), marketing: z.boolean(), version: z.number().int() });

/** Records the banner choice so we can demonstrate consent later. */
export async function POST(req: Request) {
  const body = Body.parse(await req.json());
  const session = await auth();
  const jar = await cookies();
  let anonId = jar.get("hf_anon")?.value;
  if (!anonId) {
    anonId = crypto.randomUUID();
    jar.set("hf_anon", anonId, { httpOnly: true, sameSite: "lax", secure: true, maxAge: consentConfig.maxAgeDays * 86400 });
  }
  await db.consentRecord.createMany({
    data: (["analytics", "marketing"] as const).map((purpose) => ({
      userId: session?.user?.id ?? null,
      anonId,
      purpose: `cookies:${purpose}`,
      granted: body[purpose],
      version: body.version,
    })),
  });
  return NextResponse.json({ ok: true });
}
