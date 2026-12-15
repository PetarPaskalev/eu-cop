import { screenApplication } from "@/lib/screening/pipeline";
import { buildInterviewInsights } from "@/lib/ai/interview/insights";

type Jobs = {
  "screen-application": { applicationId: string };
  "interview-insights": { interviewId: string };
};

const handlers: { [K in keyof Jobs]: (p: Jobs[K]) => Promise<unknown> } = {
  "screen-application": (p) => screenApplication(p.applicationId),
  "interview-insights": (p) => buildInterviewInsights(p.interviewId),
};

/** Fire-and-forget background work. Runs in-process via waitUntil on Vercel. */
export async function enqueue<K extends keyof Jobs>(name: K, payload: Jobs[K]) {
  const { waitUntil } = await import("@vercel/functions");
  waitUntil(
    handlers[name](payload).catch((err) => console.error(`[queue] ${name} failed`, err)),
  );
}
