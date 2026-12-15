import { getTranslations, setRequestLocale } from "next-intl/server";
import { listRedemptions } from "@/lib/api/rewards";
import { RedemptionTable } from "@/components/rewards/RedemptionTable";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "rewards" });
  return { title: t("redemption.title") };
}

async function loadMoreRedemptions(cursor: string) {
  "use server";
  return listRedemptions({ cursor, limit: "20" });
}
export default async function RewardsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("rewards");
  const [redemptions] = await Promise.all([
    listRedemptions({ limit: "20" }),
  ]);

  return (
    <main className="q-page">
      <header className="q-page__header">
        <h1>{t("redemption.title")}</h1>
      </header>
      <section aria-labelledby="rewards-redemptions">
        <h2 id="rewards-redemptions">{t("redemption.title")}</h2>
        <RedemptionTable initial={redemptions.items} nextCursor={redemptions.next_cursor} onLoadMore={loadMoreRedemptions} />
      </section>
    </main>
  );
}
