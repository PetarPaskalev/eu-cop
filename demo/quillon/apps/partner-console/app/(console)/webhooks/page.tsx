import { requirePartnerAdmin } from "@/lib/auth";
import { partnerApi } from "@/lib/api";

export const dynamic = "force-dynamic";

export default async function WebhooksPage() {
  const session = await requirePartnerAdmin();
  const { items } = await partnerApi.list("webhook-configs", { tenant_id: session.tenantId });
  return (
    <main className="pc-page">
      <h1>Webhooks</h1>
      <table className="pc-table">
        <thead>
          <tr>
            <th>Url</th>
            <th>Signing key ref</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {items.map((row) => (
            <tr key={row.id}>
              <td>{String(row.url ?? "—")}</td>
              <td>{String(row.signing_key_ref ?? "—")}</td>
              <td>{String(row.status ?? "—")}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  );
}
