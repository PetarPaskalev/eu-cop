import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { getGoal } from "@/lib/api/savings";
import { GoalForm } from "@/components/savings/GoalForm";

export default async function GoalDetailPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { id } = await params;
  const t = await getTranslations("savings");
  const row = await getGoal(id).catch(() => null);
  if (!row) notFound();
  return (
    <main className="q-page">
      <h1>{t("goal.details")}</h1>
      <GoalForm initial={row} />
    </main>
  );
}
