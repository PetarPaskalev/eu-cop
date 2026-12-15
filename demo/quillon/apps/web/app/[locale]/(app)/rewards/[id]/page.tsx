import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { getRedemption } from "@/lib/api/rewards";
import { RedemptionForm } from "@/components/rewards/RedemptionForm";

export default async function RedemptionDetailPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { id } = await params;
  const t = await getTranslations("rewards");
  const row = await getRedemption(id).catch(() => null);
  if (!row) notFound();
  return (
    <main className="q-page">
      <h1>{t("redemption.details")}</h1>
      <RedemptionForm initial={row} />
    </main>
  );
}
