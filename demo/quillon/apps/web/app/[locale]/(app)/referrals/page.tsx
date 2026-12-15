import { getTranslations, setRequestLocale } from "next-intl/server";
import { listReferralCodes, listReferralPayouts } from "@/lib/api/referrals";
import { ReferralCodeTable } from "@/components/referrals/ReferralCodeTable";
import { ReferralPayoutTable } from "@/components/referrals/ReferralPayoutTable";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "rewards" });
  return { title: t("referral_code.title") };
}

async function loadMoreReferralCodes(cursor: string) {
  "use server";
  return listReferralCodes({ cursor, limit: "20" });
}
async function loadMoreReferralPayouts(cursor: string) {
  "use server";
  return listReferralPayouts({ cursor, limit: "20" });
}
export default async function ReferralsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("rewards");
  const [referralCodes, referralPayouts] = await Promise.all([
    listReferralCodes({ limit: "20" }),
    listReferralPayouts({ limit: "20" }),
  ]);

  return (
    <main className="q-page">
      <header className="q-page__header">
        <h1>{t("referral_code.title")}</h1>
      </header>
      <section aria-labelledby="referrals-referral-codes">
        <h2 id="referrals-referral-codes">{t("referral_code.title")}</h2>
        <ReferralCodeTable initial={referralCodes.items} nextCursor={referralCodes.next_cursor} onLoadMore={loadMoreReferralCodes} />
      </section>
      <section aria-labelledby="referrals-referral-payouts">
        <h2 id="referrals-referral-payouts">{t("referral_payout.title")}</h2>
        <ReferralPayoutTable initial={referralPayouts.items} nextCursor={referralPayouts.next_cursor} onLoadMore={loadMoreReferralPayouts} />
      </section>
    </main>
  );
}
