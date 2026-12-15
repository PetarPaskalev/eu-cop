import { Suspense } from "react";

import { TraceView } from "@/components/app/trace-view";
import { Loading } from "@/components/app/ui";

export default function TracePage({ params }: PageProps<"/evals/traces/[id]">) {
  return (
    <Suspense fallback={<Loading />}>
      <Trace params={params} />
    </Suspense>
  );
}

async function Trace({ params }: { params: PageProps<"/evals/traces/[id]">["params"] }) {
  const { id } = await params;
  return <TraceView id={id} />;
}
