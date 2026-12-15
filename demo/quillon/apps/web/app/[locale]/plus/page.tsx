import { getTranslations, setRequestLocale } from "next-intl/server";
import { Button, Card, PriceTag } from "@quillon/ui";
import { getSession } from "@/lib/auth";
import { billing } from "@/lib/api/billing-plus";

export default async function PlusPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("billing.plus");
  const session = await getSession();
  const quote = session ? await billing.quote(session.token) : { monthly: { amount: 5.99 }, offerId: null };

  return (
    <main className="plus-page">
      <h1>{t("title")}</h1>
      <p className="lead">{t("subtitle")}</p>
      <Card>
        <PriceTag amount={quote.monthly.amount} currency="EUR" period={t("perMonth")} label={t("yourPrice")} />
        <ul className="perks">
          <li>{t("perks.quill")}</li>
          <li>{t("perks.insights")}</li>
          <li>{t("perks.priority")}</li>
          <li>{t("perks.cards")}</li>
        </ul>
        <Button href={`/${locale}/plus/checkout`} size="lg">
          {t("cta")}
        </Button>
        <p className="fineprint">{t("fineprint")}</p>
      </Card>
    </main>
  );
}
