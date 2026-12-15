import { getTranslations, setRequestLocale } from "next-intl/server";
import { EmployerSignupForm } from "@/components/employer/EmployerSignupForm";

export default async function EmployerSignupPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("employerSignup");
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-3xl font-bold">{t("title")}</h1>
      <div className="mt-8 rounded-xl bg-white p-8 shadow-sm"><EmployerSignupForm /></div>
    </div>
  );
}
