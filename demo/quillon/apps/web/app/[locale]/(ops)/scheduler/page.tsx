import { requireStaff } from "@/lib/staff";
import { listJobs, listJobRuns } from "@/lib/api/scheduler";
import { JobTable } from "@/components/ops/scheduler/JobTable";
import { JobRunTable } from "@/components/ops/scheduler/JobRunTable";

export const dynamic = "force-dynamic";

/** Ops console: Scheduler. Staff only; every page view is written to the audit log by the BFF. */
export default async function OpsSchedulerPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireStaff(["scheduler:read"]);
  const sp = await searchParams;
  const [jobs, jobRuns] = await Promise.all([
    listJobs({ status: sp.status, limit: "50" }),
    listJobRuns({ status: sp.status, limit: "50" }),
  ]);
  return (
    <main className="q-ops">
      <h1>Scheduler</h1>
      <JobTable initial={jobs.items} nextCursor={jobs.next_cursor} onLoadMore={loadMoreJobs} />
      <JobRunTable initial={jobRuns.items} nextCursor={jobRuns.next_cursor} onLoadMore={loadMoreJobRuns} />
    </main>
  );
}

async function loadMoreJobs(cursor: string) {
  "use server";
  return listJobs({ cursor, limit: "50" });
}
async function loadMoreJobRuns(cursor: string) {
  "use server";
  return listJobRuns({ cursor, limit: "50" });
}
