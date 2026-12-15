import { getTranslations, setRequestLocale } from "next-intl/server";
import { CheckoutForm } from "@/components/premium/CheckoutForm";
import { CountdownBanner } from "@/components/CountdownBanner";

export default async function PremiumCheckoutPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("checkout");
  return (
    <>
      <CountdownBanner />
      <div className="mx-auto max-w-md py-10">
        <h1 className="mb-6 text-3xl font-bold">{t("title")}</h1>
        <CheckoutForm />
      </div>
    </>
  );
}
