import { db } from "@/lib/db";
import { retention } from "@/config/retention";
import { deleteObject } from "@/lib/storage";

const monthsAgo = (m: number) => {
  const d = new Date();
  d.setMonth(d.getMonth() - m);
  return d;
};
const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000);

/**
 * Nightly purge. Applications stay searchable in the employer's talent pool until
 * they reach the retention limit, then are hard-deleted with their CV and recording.
 */
export async function purgeExpired() {
  const rejected = await db.application.findMany({
    where: { status: "REJECTED", rejectedAt: { lt: monthsAgo(retention.rejectedApplicationMonths) } },
    select: { id: true, cvId: true, interview: { select: { recordingKey: true } } },
  });
  const withdrawn = await db.application.findMany({
    where: { status: "WITHDRAWN", createdAt: { lt: monthsAgo(retention.withdrawnApplicationMonths) } },
    select: { id: true, cvId: true, interview: { select: { recordingKey: true } } },
  });

  for (const a of [...rejected, ...withdrawn]) {
    if (a.interview?.recordingKey) await deleteObject(a.interview.recordingKey);
    await db.application.delete({ where: { id: a.id } });
  }

  await db.interview.updateMany({
    where: { submittedAt: { lt: daysAgo(retention.interviewRecordingDays) } },
    data: { recordingKey: null },
  });
  await db.assistantMessage.deleteMany({ where: { createdAt: { lt: daysAgo(retention.assistantTranscriptDays) } } });
  await db.user.deleteMany({ where: { deletedAt: { lt: daysAgo(retention.deletedAccountGraceDays) } } });

  return { applications: rejected.length + withdrawn.length };
}
