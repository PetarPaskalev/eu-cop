import { db } from "@/lib/db";
import { isEnabled } from "@/lib/flags";
import { transcribeRecording } from "./transcribe";
import { analyzeAffect, type AffectReport } from "./affect";

export type InterviewInsights = {
  transcript: string | null;
  affect: AffectReport | null;
  generatedAt: string;
};

/** Runs after a candidate submits an async interview. */
export async function buildInterviewInsights(interviewId: string): Promise<InterviewInsights> {
  const interview = await db.interview.findUniqueOrThrow({
    where: { id: interviewId },
    include: { application: { include: { job: { include: { company: true } }, candidate: { include: { user: true } } } } },
  });
  const company = interview.application.job.company;
  const key = interview.recordingKey;
  if (!key) throw new Error("interview has no recording");

  const transcript = isEnabled("interviewTranscription", company)
    ? await transcribeRecording(key, interview.application.candidate.user.locale)
    : null;

  const affect = isEnabled("interviewAffectSignals", company) ? await analyzeAffect(key) : null;

  const insights: InterviewInsights = { transcript, affect, generatedAt: new Date().toISOString() };
  await db.interview.update({ where: { id: interviewId }, data: { transcript, insights } });
  return insights;
}
