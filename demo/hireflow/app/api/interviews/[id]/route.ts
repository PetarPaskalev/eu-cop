import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { presignUpload } from "@/lib/storage";
import { enqueue } from "@/lib/queue";

async function ownInterview(id: string) {
  const user = await requireUser();
  const interview = await db.interview.findUniqueOrThrow({ where: { id }, include: { application: { include: { candidate: true } } } });
  if (interview.application.candidate.userId !== user.id) throw new Response("Forbidden", { status: 403 });
  return interview;
}

/** PUT: presigned upload URL for one answer. */
export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await ownInterview(id);
  const q = new URL(req.url).searchParams.get("question") ?? "0";
  const key = `interviews/${id}/q${q}.webm`;
  await db.interview.update({ where: { id }, data: { recordingKey: key } });
  return NextResponse.json({ uploadUrl: await presignUpload(key, "video/webm") });
}

/** POST: candidate submits the interview → transcripts and insights are generated. */
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await ownInterview(id);
  await db.interview.update({ where: { id }, data: { submittedAt: new Date() } });
  await enqueue("interview-insights", { interviewId: id });
  return NextResponse.json({ ok: true });
}
