import { getTranslations, setRequestLocale } from "next-intl/server";
import { listPolicies } from "@/lib/api/insurance-policies";
import { PolicyTable } from "@/components/insurance/PolicyTable";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "insurance" });
  return { title: t("policy.title") };
}

async function loadMorePolicies(cursor: string) {
  "use server";
  return listPolicies({ cursor, limit: "20" });
}
export default async function InsurancePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("insurance");
  const [policies] = await Promise.all([
    listPolicies({ limit: "20" }),
  ]);

  return (
    <main className="q-page">
      <header className="q-page__header">
        <h1>{t("policy.title")}</h1>
      </header>
      <section aria-labelledby="insurance-policies">
        <h2 id="insurance-policies">{t("policy.title")}</h2>
        <PolicyTable initial={policies.items} nextCursor={policies.next_cursor} onLoadMore={loadMorePolicies} />
      </section>
    </main>
  );
}
