import { db } from "@/lib/db";

/**
 * Data portability export: everything the candidate provided to us, in a
 * structured, machine-readable format (JSON). Excludes data about other people
 * (e.g. recruiter notes) and our derived scores.
 */
export async function buildCandidateExport(userId: string) {
  const user = await db.user.findUniqueOrThrow({
    where: { id: userId },
    include: {
      candidate: { include: { cvs: true, applications: { include: { job: { select: { title: true } } } } } },
      consents: true,
    },
  });
  const c = user.candidate;
  return {
    format: "hireflow.candidate-export/v2",
    exportedAt: new Date().toISOString(),
    account: { email: user.email, name: user.name, locale: user.locale, createdAt: user.createdAt },
    profile: c && {
      firstName: c.firstName,
      lastName: c.lastName,
      headline: c.headline,
      phone: c.phone,
      country: c.country,
      city: c.city,
      postcode: c.postcode,
      skills: c.skills,
    },
    cvs: c?.cvs.map((cv) => ({ uploadedAt: cv.createdAt, text: cv.text })) ?? [],
    applications:
      c?.applications.map((a) => ({ job: a.job.title, appliedAt: a.createdAt, status: a.status })) ?? [],
    consents: user.consents.map((k) => ({ purpose: k.purpose, granted: k.granted, at: k.createdAt })),
  };
}
