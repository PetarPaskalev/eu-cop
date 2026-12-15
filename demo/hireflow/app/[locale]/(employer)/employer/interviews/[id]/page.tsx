import { setRequestLocale } from "next-intl/server";
import { db } from "@/lib/db";
import { requireRecruiter } from "@/lib/auth";
import { InterviewInsightsPanel } from "@/components/employer/InterviewInsightsPanel";
import type { InterviewInsights } from "@/lib/ai/interview/insights";

export default async function InterviewReviewPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const interview = await db.interview.findUniqueOrThrow({
    where: { id },
    include: { application: { include: { job: true, candidate: true } } },
  });
  await requireRecruiter(interview.application.job.companyId);
  const c = interview.application.candidate;

  return (
    <div className="grid gap-8 md:grid-cols-[2fr_1fr]">
      <div>
        <h1 className="text-xl font-bold">{c.firstName} {c.lastName} · {interview.application.job.title}</h1>
        <video controls src={`/api/interviews/${id}/recording`} className="mt-4 aspect-video w-full rounded-xl bg-black" />
      </div>
      <InterviewInsightsPanel insights={interview.insights as InterviewInsights | null} />
    </div>
  );
}
