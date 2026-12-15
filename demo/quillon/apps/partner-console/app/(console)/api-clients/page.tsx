import { requirePartnerAdmin } from "@/lib/auth";
import { partnerApi } from "@/lib/api";

export const dynamic = "force-dynamic";

export default async function ApiClientsPage() {
  const session = await requirePartnerAdmin();
  const { items } = await partnerApi.list("api-clients", { tenant_id: session.tenantId });
  return (
    <main className="pc-page">
      <h1>Api clients</h1>
      <table className="pc-table">
        <thead>
          <tr>
            <th>Client name</th>
            <th>Rotated at</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {items.map((row) => (
            <tr key={row.id}>
              <td>{String(row.client_name ?? "—")}</td>
              <td>{String(row.rotated_at ?? "—")}</td>
              <td>{String(row.status ?? "—")}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  );
}
