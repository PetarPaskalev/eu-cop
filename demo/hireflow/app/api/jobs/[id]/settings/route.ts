import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireRecruiter } from "@/lib/auth";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const job = await db.job.findUniqueOrThrow({ where: { id } });
  await requireRecruiter(job.companyId);
  const form = await req.formData();
  await db.job.update({
    where: { id },
    data: {
      autoRejectEnabled: form.get("autoRejectEnabled") === "on",
      autoRejectBelow: Math.min(90, Math.max(0, Number(form.get("autoRejectBelow") ?? job.autoRejectBelow))),
    },
  });
  return NextResponse.redirect(new URL(`/employer/jobs/${id}/candidates`, req.url), 303);
}
