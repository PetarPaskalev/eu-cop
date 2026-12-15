import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { getDispute } from "@/lib/api/disputes";
import { DisputeForm } from "@/components/disputes/DisputeForm";

export default async function DisputeDetailPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { id } = await params;
  const t = await getTranslations("disputes");
  const row = await getDispute(id).catch(() => null);
  if (!row) notFound();
  return (
    <main className="q-page">
      <h1>{t("dispute.details")}</h1>
      <DisputeForm initial={row} />
    </main>
  );
}
