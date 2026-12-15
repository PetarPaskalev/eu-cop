import { getTranslations, setRequestLocale } from "next-intl/server";
import { listStatements, listStatementExports } from "@/lib/api/statements";
import { StatementTable } from "@/components/statements/StatementTable";
import { StatementExportTable } from "@/components/statements/StatementExportTable";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "statements" });
  return { title: t("statement.title") };
}

async function loadMoreStatements(cursor: string) {
  "use server";
  return listStatements({ cursor, limit: "20" });
}
async function loadMoreStatementExports(cursor: string) {
  "use server";
  return listStatementExports({ cursor, limit: "20" });
}
export default async function StatementsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("statements");
  const [statements, statementExports] = await Promise.all([
    listStatements({ limit: "20" }),
    listStatementExports({ limit: "20" }),
  ]);

  return (
    <main className="q-page">
      <header className="q-page__header">
        <h1>{t("statement.title")}</h1>
      </header>
      <section aria-labelledby="statements-statements">
        <h2 id="statements-statements">{t("statement.title")}</h2>
        <StatementTable initial={statements.items} nextCursor={statements.next_cursor} onLoadMore={loadMoreStatements} />
      </section>
      <section aria-labelledby="statements-statement-exports">
        <h2 id="statements-statement-exports">{t("statement_export.title")}</h2>
        <StatementExportTable initial={statementExports.items} nextCursor={statementExports.next_cursor} onLoadMore={loadMoreStatementExports} />
      </section>
    </main>
  );
}
