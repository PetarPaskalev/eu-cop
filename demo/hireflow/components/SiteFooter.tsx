import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/routing";

export async function SiteFooter() {
  const t = await getTranslations("footer");
  return (
    <footer className="mt-24 border-t py-10 text-sm text-slate-500">
      <div className="mx-auto flex max-w-6xl flex-wrap gap-6 px-4">
        <Link href="/legal/terms">{t("terms")}</Link>
        <Link href="/legal/privacy">{t("privacy")}</Link>
        <Link href="/legal/dpa">{t("dpa")}</Link>
        <Link href="/legal/subprocessors">{t("subprocessors")}</Link>
        <button data-open-consent>{t("cookies")}</button>
        <span className="ml-auto">{t("company")}</span>
      </div>
    </footer>
  );
}
