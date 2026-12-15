import { requireStaff } from "@/lib/staff";
import { listTenants, listUsageRecords } from "@/lib/api/partner-gateway";
import { TenantTable } from "@/components/ops/partners/TenantTable";
import { UsageRecordTable } from "@/components/ops/partners/UsageRecordTable";

export const dynamic = "force-dynamic";

/** Ops console: Partners. Staff only; every page view is written to the audit log by the BFF. */
export default async function OpsPartnersPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireStaff(["partner-gateway:read"]);
  const sp = await searchParams;
  const [tenants, usageRecords] = await Promise.all([
    listTenants({ status: sp.status, limit: "50" }),
    listUsageRecords({ status: sp.status, limit: "50" }),
  ]);
  return (
    <main className="q-ops">
      <h1>Partners</h1>
      <TenantTable initial={tenants.items} nextCursor={tenants.next_cursor} onLoadMore={loadMoreTenants} />
      <UsageRecordTable initial={usageRecords.items} nextCursor={usageRecords.next_cursor} onLoadMore={loadMoreUsageRecords} />
    </main>
  );
}

async function loadMoreTenants(cursor: string) {
  "use server";
  return listTenants({ cursor, limit: "50" });
}
async function loadMoreUsageRecords(cursor: string) {
  "use server";
  return listUsageRecords({ cursor, limit: "50" });
}
