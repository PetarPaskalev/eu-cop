import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { toPublicProfile } from "@/lib/candidates/serialize";

// Public, unauthenticated: powers /p/[handle] and the LinkedIn share preview.
export async function GET(_req: Request, { params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;
  const profile = await db.candidateProfile.findUnique({ where: { handle } });
  if (!profile || !profile.isPublic) return NextResponse.json({ error: "not_found" }, { status: 404 });
  return NextResponse.json(toPublicProfile(profile), {
    headers: { "cache-control": "public, s-maxage=300, stale-while-revalidate=86400" },
  });
}
