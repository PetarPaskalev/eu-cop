import { getTranslations, setRequestLocale } from "next-intl/server";
import { candidatePremium, formatEUR } from "@/config/pricing";
import { CountdownBanner } from "@/components/CountdownBanner";
import { Link } from "@/i18n/routing";

export default async function PremiumPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("premium");

  return (
    <>
      <CountdownBanner />
      <section className="mx-auto max-w-xl py-10 text-center">
        <h1 className="text-4xl font-bold">{t("title")}</h1>
        <p className="mt-2 text-slate-600">{t("subtitle")}</p>
        <p className="mt-6 text-2xl font-semibold">
          {t("introOffer", {
            intro: formatEUR(candidatePremium.introPrice, locale),
            months: candidatePremium.introMonths,
            price: formatEUR(candidatePremium.monthlyPrice, locale),
          })}
        </p>
        <p className="text-xs text-slate-500">{t("vatIncluded")}</p>
        <ul className="mx-auto mt-6 max-w-sm space-y-2 text-left">
          {candidatePremium.perks.map((p) => <li key={p}>✓ {p}</li>)}
        </ul>
        <Link href="/premium/checkout" className="btn-primary mt-8 inline-block">{t("cta")}</Link>
      </section>
    </>
  );
}
