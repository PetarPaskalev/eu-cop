import { setRequestLocale } from "next-intl/server";
import { db } from "@/lib/db";
import { requireRecruiter } from "@/lib/auth";
import { CandidateTable, type CandidateRow } from "@/components/employer/CandidateTable";

export default async function JobCandidatesPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const job = await db.job.findUniqueOrThrow({ where: { id } });
  await requireRecruiter(job.companyId);

  const apps = await db.application.findMany({
    where: { jobId: id },
    include: { candidate: true },
    orderBy: { fitScore: "desc" },
  });
  const rows: CandidateRow[] = apps.map((a) => ({
    applicationId: a.id,
    name: `${a.candidate.firstName} ${a.candidate.lastName}`,
    headline: a.candidate.headline,
    city: a.candidate.city,
    fitScore: a.fitScore,
    status: a.status,
    rejectionReason: a.rejectionReason,
    appliedAt: a.createdAt.toISOString(),
  }));

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">{job.title}</h1>
      <CandidateTable rows={rows} />
    </div>
  );
}
