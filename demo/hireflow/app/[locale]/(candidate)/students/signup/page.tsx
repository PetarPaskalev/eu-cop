import { getTranslations, setRequestLocale } from "next-intl/server";
import { StudentSignupForm } from "@/components/candidate/StudentSignupForm";

export default async function StudentSignupPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("students");
  return (
    <div className="mx-auto max-w-md">
      <h1 className="text-3xl font-bold">{t("signupTitle")}</h1>
      <p className="mt-2 text-slate-600">{t("subtitle")}</p>
      <div className="mt-8"><StudentSignupForm /></div>
    </div>
  );
}
