import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/routing";
import { LocaleSwitcher } from "./LocaleSwitcher";

export async function SiteHeader() {
  const t = await getTranslations("nav");
  return (
    <header className="border-b bg-white">
      <nav className="mx-auto flex max-w-6xl items-center gap-6 px-4 py-3 text-sm">
        <Link href="/" className="text-lg font-bold">HireFlow</Link>
        <Link href="/jobs">{t("jobs")}</Link>
        <Link href="/students">{t("students")}</Link>
        <Link href="/premium">{t("premium")}</Link>
        <Link href="/pricing">{t("employers")}</Link>
        <div className="ml-auto flex items-center gap-4">
          <LocaleSwitcher />
          <Link href="/signup">{t("login")}</Link>
          <Link href="/signup" className="btn-primary">{t("signup")}</Link>
        </div>
      </nav>
    </header>
  );
}
