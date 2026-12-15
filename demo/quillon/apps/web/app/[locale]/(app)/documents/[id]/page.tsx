import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { getDocument } from "@/lib/api/documents";
import { DocumentForm } from "@/components/documents/DocumentForm";

export default async function DocumentDetailPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { id } = await params;
  const t = await getTranslations("common");
  const row = await getDocument(id).catch(() => null);
  if (!row) notFound();
  return (
    <main className="q-page">
      <h1>{t("document.details")}</h1>
      <DocumentForm initial={row} />
    </main>
  );
}
