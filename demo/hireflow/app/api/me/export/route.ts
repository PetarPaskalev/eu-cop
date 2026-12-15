import { requireUser } from "@/lib/auth";
import { buildCandidateExport } from "@/lib/candidates/export";

export async function GET() {
  const user = await requireUser();
  const data = await buildCandidateExport(user.id);
  return new Response(JSON.stringify(data, null, 2), {
    headers: {
      "content-type": "application/json; charset=utf-8",
      "content-disposition": `attachment; filename="hireflow-export-${new Date().toISOString().slice(0, 10)}.json"`,
    },
  });
}
