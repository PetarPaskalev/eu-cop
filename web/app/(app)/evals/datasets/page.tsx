"use client";

import { ErrorNote, Loading, More, PageHeader, PatchBlock } from "@/components/app/ui";
import { useDatasets } from "@/lib/api";

export default function DatasetsPage() {
  const { data, error, isLoading } = useDatasets();
  return (
    <>
      <PageHeader title="Test cases" back={{ href: "/evals", label: "Experiments" }} />
      {error ? (
        <ErrorNote error={error} />
      ) : isLoading || !data ? (
        <Loading />
      ) : (
        data.map((d) => (
          <section key={d.id} className="p-6">
            <h2 className="text-[1rem] font-semibold">
              {d.name} <span className="font-normal text-quiet">{d.items.length} variants</span>
            </h2>
            <ul className="mt-3 divide-y divide-rule rounded-xl border border-rule bg-surface">
              {d.items.map((item) => (
                <li key={item.id} className="grid gap-2 px-4 py-3 sm:grid-cols-[12rem_minmax(0,1fr)]">
                  <span className="font-mono text-[0.85rem] font-medium">{item.variant}</span>
                  <div className="space-y-1.5">
                    <p className="text-[0.88rem]">
                      {typeof item.metadata.expect === "string"
                        ? item.metadata.expect
                        : item.input.patch
                          ? "Variant"
                          : "Base app with planted problems"}
                    </p>
                    {item.input.patch && (
                      <More label="Change">
                        <PatchBlock patch={item.input.patch} />
                      </More>
                    )}
                  </div>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-[0.8rem] text-quiet">Answer keys stay outside the audited code, so the model never sees them.</p>
          </section>
        ))
      )}
    </>
  );
}
