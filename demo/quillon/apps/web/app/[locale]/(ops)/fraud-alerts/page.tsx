import { requireStaff } from "@/lib/staff";
import { listAlerts, listCases } from "@/lib/api/fraud";
import { AlertTable } from "@/components/ops/fraud-alerts/AlertTable";
import { CaseTable } from "@/components/ops/fraud-alerts/CaseTable";

export const dynamic = "force-dynamic";

/** Ops console: Fraud alerts. Staff only; every page view is written to the audit log by the BFF. */
export default async function OpsFraudAlertsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireStaff(["fraud:read"]);
  const sp = await searchParams;
  const [alerts, cases] = await Promise.all([
    listAlerts({ status: sp.status, limit: "50" }),
    listCases({ status: sp.status, limit: "50" }),
  ]);
  return (
    <main className="q-ops">
      <h1>Fraud alerts</h1>
      <AlertTable initial={alerts.items} nextCursor={alerts.next_cursor} onLoadMore={loadMoreAlerts} />
      <CaseTable initial={cases.items} nextCursor={cases.next_cursor} onLoadMore={loadMoreCases} />
    </main>
  );
}

async function loadMoreAlerts(cursor: string) {
  "use server";
  return listAlerts({ cursor, limit: "50" });
}
async function loadMoreCases(cursor: string) {
  "use server";
  return listCases({ cursor, limit: "50" });
}
