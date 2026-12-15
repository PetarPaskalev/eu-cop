import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/routing";

const COUNTRIES = ["NL", "BG", "Other"];

export default async function CandidateSignupPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("signup");

  return (
    <div className="mx-auto max-w-md">
      <h1 className="text-3xl font-bold">{t("title")}</h1>
      <form action="/api/candidates/signup" method="post" className="mt-8 space-y-4">
        <input type="hidden" name="locale" value={locale} />
        <label className="block"><span className="label">{t("email")}</span><input name="email" type="email" required className="input" /></label>
        <div className="grid grid-cols-2 gap-3">
          <label><span className="label">{t("firstName")}</span><input name="firstName" required className="input" /></label>
          <label><span className="label">{t("lastName")}</span><input name="lastName" required className="input" /></label>
        </div>
        <label className="block">
          <span className="label">{t("country")}</span>
          <select name="country" className="input">{COUNTRIES.map((c) => <option key={c}>{c}</option>)}</select>
        </label>
        <label className="flex gap-2 text-sm"><input type="checkbox" name="adult" required /> {t("adult")}</label>
        <label className="flex gap-2 text-sm">
          <input type="checkbox" name="privacy" required /> <Link href="/legal/privacy" className="underline">{t("privacy")}</Link>
        </label>
        <button className="btn-primary w-full">{t("submit")}</button>
      </form>
    </div>
  );
}
