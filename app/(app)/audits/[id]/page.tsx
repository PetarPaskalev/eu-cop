import { Suspense } from "react";

import { AuditWorkspace } from "@/components/app/audit-workspace";
import { Loading } from "@/components/app/ui";

export default function AuditPage({ params }: PageProps<"/audits/[id]">) {
  return (
    <Suspense fallback={<Loading />}>
      <Workspace params={params} />
    </Suspense>
  );
}

async function Workspace({ params }: { params: PageProps<"/audits/[id]">["params"] }) {
  const { id } = await params;
  return <AuditWorkspace id={id} />;
}
