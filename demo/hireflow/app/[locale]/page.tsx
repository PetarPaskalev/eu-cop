import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/routing";

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("home");

  return (
    <div className="space-y-20">
      <section className="py-12 text-center">
        <h1 className="text-5xl font-bold tracking-tight">{t("heroTitle")}</h1>
        <p className="mx-auto mt-4 max-w-2xl text-lg text-slate-600">{t("heroSubtitle")}</p>
        <div className="mt-8 flex justify-center gap-3">
          <Link href="/employer/signup" className="btn-primary">{t("ctaEmployer")}</Link>
          <Link href="/jobs" className="btn-secondary">{t("ctaCandidate")}</Link>
        </div>
        <p className="mt-6 text-sm text-slate-500">{t("trustedBy")}</p>
      </section>

      <section className="grid gap-8 md:grid-cols-3">
        {(["Ranking", "Interviews", "Assistant"] as const).map((k) => (
          <article key={k} className="rounded-xl bg-white p-6 shadow-sm">
            <h2 className="font-semibold">{t(`feature${k}Title`)}</h2>
            <p className="mt-2 text-sm text-slate-600">{t(`feature${k}Body`)}</p>
          </article>
        ))}
      </section>

      <section className="rounded-2xl bg-indigo-50 p-10">
        <h2 className="text-2xl font-bold">{t("studentsTitle")}</h2>
        <p className="mt-2 text-slate-700">{t("studentsBody")}</p>
        <Link href="/students" className="btn-primary mt-6 inline-block">{t("studentsCta")}</Link>
      </section>
    </div>
  );
}
