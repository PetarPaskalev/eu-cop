import { db } from "@/lib/db";
import { parseCv } from "@/lib/ai/cv-parser";
import { scoreCandidate, type JobRequirements } from "@/lib/ai/ranking/score";
import { autoReject } from "./auto-reject";

/**
 * Screening pipeline, run for every new application (queued from POST /api/applications).
 *   1. parse the CV into structured data
 *   2. compute the Match Score against the job requirements
 *   3. apply the job's auto-screening rule
 */
export async function screenApplication(applicationId: string) {
  const app = await db.application.findUniqueOrThrow({
    where: { id: applicationId },
    include: { job: true },
  });
  const cv = await db.cvDocument.findUniqueOrThrow({ where: { id: app.cvId } });

  await db.application.update({ where: { id: app.id }, data: { status: "SCREENING" } });

  const parsed = cv.parsed ? (cv.parsed as never) : await parseCv(cv.text);
  if (!cv.parsed) await db.cvDocument.update({ where: { id: cv.id }, data: { parsed } });

  const { score, breakdown } = scoreCandidate(parsed, app.job.requirements as JobRequirements);
  await db.application.update({
    where: { id: app.id },
    data: { fitScore: score, scoreBreakdown: breakdown, status: "NEW" },
  });

  if (app.job.autoRejectEnabled && score < app.job.autoRejectBelow) {
    await autoReject(app.id);
    return { score, rejected: true };
  }
  return { score, rejected: false };
}
