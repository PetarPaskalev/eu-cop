import { getTranslations, setRequestLocale } from "next-intl/server";
import { db } from "@/lib/db";
import { Link } from "@/i18n/routing";

export default async function StudentJobsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("students");
  const jobs = await db.job.findMany({
    where: { isStudentJob: true, status: "open" },
    include: { company: { select: { name: true } } },
    orderBy: { createdAt: "desc" },
    take: 30,
  });

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-4xl font-bold">{t("title")}</h1>
        <p className="mt-2 text-lg text-slate-600">{t("subtitle")}</p>
        <Link href="/students/signup" className="btn-primary mt-6 inline-block">{t("signupTitle")}</Link>
      </header>
      <ul className="grid gap-4 md:grid-cols-2">
        {jobs.map((j) => (
          <li key={j.id} className="rounded-xl bg-white p-5 shadow-sm">
            <Link href={`/jobs/${j.id}/apply`} className="font-semibold">{j.title}</Link>
            <p className="text-sm text-slate-500">{j.company.name} · {j.location}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
