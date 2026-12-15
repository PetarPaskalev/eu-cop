import { requirePartnerAdmin } from "@/lib/auth";
import { partnerApi } from "@/lib/api";

export const dynamic = "force-dynamic";

export default async function UsagePage() {
  const session = await requirePartnerAdmin();
  const { items } = await partnerApi.list("usage-records", { tenant_id: session.tenantId });
  return (
    <main className="pc-page">
      <h1>Usage</h1>
      <table className="pc-table">
        <thead>
          <tr>
            <th>Period</th>
            <th>Api calls</th>
            <th>Active end users</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {items.map((row) => (
            <tr key={row.id}>
              <td>{String(row.period ?? "—")}</td>
              <td>{String(row.api_calls ?? "—")}</td>
              <td>{String(row.active_end_users ?? "—")}</td>
              <td>{String(row.status ?? "—")}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  );
}
