import { getTranslations, setRequestLocale } from "next-intl/server";
import { listGoals } from "@/lib/api/savings";
import { GoalTable } from "@/components/savings/GoalTable";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "savings" });
  return { title: t("goal.title") };
}

async function loadMoreGoals(cursor: string) {
  "use server";
  return listGoals({ cursor, limit: "20" });
}
export default async function SavingsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("savings");
  const [goals] = await Promise.all([
    listGoals({ limit: "20" }),
  ]);

  return (
    <main className="q-page">
      <header className="q-page__header">
        <h1>{t("goal.title")}</h1>
      </header>
      <section aria-labelledby="savings-goals">
        <h2 id="savings-goals">{t("goal.title")}</h2>
        <GoalTable initial={goals.items} nextCursor={goals.next_cursor} onLoadMore={loadMoreGoals} />
      </section>
    </main>
  );
}
