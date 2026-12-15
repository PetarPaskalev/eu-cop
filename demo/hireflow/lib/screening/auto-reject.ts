import { db } from "@/lib/db";
import { sendEmail } from "@/lib/email/send";
import { rejectionEmail } from "@/lib/email/templates/rejection";

/**
 * Rejects an application that scored below the job's threshold and notifies the
 * candidate straight away, so candidates aren't left waiting and recruiters don't
 * have to triage low-fit applications by hand.
 */
export async function autoReject(applicationId: string) {
  const app = await db.application.update({
    where: { id: applicationId },
    data: { status: "REJECTED", rejectedAt: new Date(), rejectionReason: "auto", decidedById: null },
    include: { job: { include: { company: true } }, candidate: { include: { user: true } } },
  });

  const { subject, html } = rejectionEmail({
    locale: app.candidate.user.locale,
    firstName: app.candidate.firstName,
    jobTitle: app.job.title,
    companyName: app.job.company.name,
  });
  await sendEmail({ to: app.candidate.user.email, subject, html });
}
