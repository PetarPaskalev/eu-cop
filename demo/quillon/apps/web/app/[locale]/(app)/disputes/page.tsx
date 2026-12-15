import { getTranslations, setRequestLocale } from "next-intl/server";
import { listDisputes } from "@/lib/api/disputes";
import { DisputeTable } from "@/components/disputes/DisputeTable";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "disputes" });
  return { title: t("dispute.title") };
}

async function loadMoreDisputes(cursor: string) {
  "use server";
  return listDisputes({ cursor, limit: "20" });
}
export default async function DisputesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("disputes");
  const [disputes] = await Promise.all([
    listDisputes({ limit: "20" }),
  ]);

  return (
    <main className="q-page">
      <header className="q-page__header">
        <h1>{t("dispute.title")}</h1>
      </header>
      <section aria-labelledby="disputes-disputes">
        <h2 id="disputes-disputes">{t("dispute.title")}</h2>
        <DisputeTable initial={disputes.items} nextCursor={disputes.next_cursor} onLoadMore={loadMoreDisputes} />
      </section>
    </main>
  );
}
