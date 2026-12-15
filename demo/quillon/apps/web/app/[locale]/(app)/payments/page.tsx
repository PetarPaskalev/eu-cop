import { getTranslations, setRequestLocale } from "next-intl/server";
import { listTransfers } from "@/lib/api/payments";
import { TransferTable } from "@/components/payments/TransferTable";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "payments" });
  return { title: t("transfer.title") };
}

async function loadMoreTransfers(cursor: string) {
  "use server";
  return listTransfers({ cursor, limit: "20" });
}
export default async function PaymentsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("payments");
  const [transfers] = await Promise.all([
    listTransfers({ limit: "20" }),
  ]);

  return (
    <main className="q-page">
      <header className="q-page__header">
        <h1>{t("transfer.title")}</h1>
      </header>
      <section aria-labelledby="payments-transfers">
        <h2 id="payments-transfers">{t("transfer.title")}</h2>
        <TransferTable initial={transfers.items} nextCursor={transfers.next_cursor} onLoadMore={loadMoreTransfers} />
      </section>
    </main>
  );
}
