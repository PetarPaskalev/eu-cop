import { getTranslations, setRequestLocale } from "next-intl/server";
import { employerPlans, candidatePremium, formatEUR } from "@/config/pricing";
import { Link } from "@/i18n/routing";

export default async function PricingPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("pricing");

  return (
    <div className="space-y-16">
      <h1 className="text-center text-4xl font-bold">{t("title")}</h1>
      <div className="grid gap-6 md:grid-cols-3">
        {Object.entries(employerPlans).map(([id, plan]) => (
          <div key={id} className="rounded-xl bg-white p-6 shadow-sm">
            <h2 className="text-xl font-semibold">{plan.name}</h2>
            {plan.pricePerSeatMonthly ? (
              <p className="mt-2 text-3xl font-bold">
                {formatEUR(plan.pricePerSeatMonthly, locale)} <span className="text-sm font-normal text-slate-500">{t("perSeat")}</span>
              </p>
            ) : (
              <p className="mt-2 text-xl">{t("contactSales")}</p>
            )}
            <ul className="mt-4 space-y-1 text-sm">{plan.features.map((f) => <li key={f}>✓ {f}</li>)}</ul>
          </div>
        ))}
      </div>
      <p className="text-center text-xs text-slate-500">{t("exVat")}</p>

      <section className="rounded-xl bg-white p-8 text-center shadow-sm">
        <h2 className="text-2xl font-semibold">{t("candidatesTitle")}</h2>
        <p className="mt-2 text-slate-600">{t("candidatesBody")}</p>
        <Link href="/premium" className="btn-secondary mt-4 inline-block">
          Premium · {formatEUR(candidatePremium.monthlyPrice, locale)}
        </Link>
      </section>
    </div>
  );
}
