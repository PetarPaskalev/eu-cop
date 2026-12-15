import { getTranslations, setRequestLocale } from "next-intl/server";
import { listCards } from "@/lib/api/cards";
import { CardTable } from "@/components/cards/CardTable";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "cards" });
  return { title: t("card.title") };
}

async function loadMoreCards(cursor: string) {
  "use server";
  return listCards({ cursor, limit: "20" });
}
export default async function CardsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("cards");
  const [cards] = await Promise.all([
    listCards({ limit: "20" }),
  ]);

  return (
    <main className="q-page">
      <header className="q-page__header">
        <h1>{t("card.title")}</h1>
      </header>
      <section aria-labelledby="cards-cards">
        <h2 id="cards-cards">{t("card.title")}</h2>
        <CardTable initial={cards.items} nextCursor={cards.next_cursor} onLoadMore={loadMoreCards} />
      </section>
    </main>
  );
}
