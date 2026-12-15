import { requirePartnerAdmin } from "@/lib/auth";
import { partnerApi } from "@/lib/api";

export const dynamic = "force-dynamic";

export default async function TenantsPage() {
  const session = await requirePartnerAdmin();
  const { items } = await partnerApi.list("tenants", { tenant_id: session.tenantId });
  return (
    <main className="pc-page">
      <h1>Tenants</h1>
      <table className="pc-table">
        <thead>
          <tr>
            <th>Legal name</th>
            <th>Country</th>
            <th>Bic</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {items.map((row) => (
            <tr key={row.id}>
              <td>{String(row.legal_name ?? "—")}</td>
              <td>{String(row.country ?? "—")}</td>
              <td>{String(row.bic ?? "—")}</td>
              <td>{String(row.status ?? "—")}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  );
}
