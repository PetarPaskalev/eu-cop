import { getTranslations, setRequestLocale } from "next-intl/server";
import { listDocuments } from "@/lib/api/documents";
import { DocumentTable } from "@/components/documents/DocumentTable";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "common" });
  return { title: t("document.title") };
}

async function loadMoreDocuments(cursor: string) {
  "use server";
  return listDocuments({ cursor, limit: "20" });
}
export default async function DocumentsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("common");
  const [documents] = await Promise.all([
    listDocuments({ limit: "20" }),
  ]);

  return (
    <main className="q-page">
      <header className="q-page__header">
        <h1>{t("document.title")}</h1>
      </header>
      <section aria-labelledby="documents-documents">
        <h2 id="documents-documents">{t("document.title")}</h2>
        <DocumentTable initial={documents.items} nextCursor={documents.next_cursor} onLoadMore={loadMoreDocuments} />
      </section>
    </main>
  );
}
