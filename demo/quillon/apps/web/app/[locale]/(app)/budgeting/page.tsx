import { getTranslations, setRequestLocale } from "next-intl/server";
import { listBudgets } from "@/lib/api/budgeting";
import { BudgetTable } from "@/components/budgeting/BudgetTable";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "budgeting" });
  return { title: t("budget.title") };
}

async function loadMoreBudgets(cursor: string) {
  "use server";
  return listBudgets({ cursor, limit: "20" });
}
export default async function BudgetingPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("budgeting");
  const [budgets] = await Promise.all([
    listBudgets({ limit: "20" }),
  ]);

  return (
    <main className="q-page">
      <header className="q-page__header">
        <h1>{t("budget.title")}</h1>
      </header>
      <section aria-labelledby="budgeting-budgets">
        <h2 id="budgeting-budgets">{t("budget.title")}</h2>
        <BudgetTable initial={budgets.items} nextCursor={budgets.next_cursor} onLoadMore={loadMoreBudgets} />
      </section>
    </main>
  );
}
