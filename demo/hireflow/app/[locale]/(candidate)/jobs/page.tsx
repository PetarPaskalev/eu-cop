import { setRequestLocale } from "next-intl/server";
import { db } from "@/lib/db";
import { Link } from "@/i18n/routing";

export default async function JobsPage({ params, searchParams }: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ q?: string; city?: string }>;
}) {
  const { locale } = await params;
  const { q, city } = await searchParams;
  setRequestLocale(locale);
  const jobs = await db.job.findMany({
    where: {
      status: "open",
      ...(q ? { title: { contains: q, mode: "insensitive" } } : {}),
      ...(city ? { location: { contains: city, mode: "insensitive" } } : {}),
    },
    include: { company: { select: { name: true } } },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  return (
    <ul className="space-y-3">
      {jobs.map((j) => (
        <li key={j.id} className="rounded-xl bg-white p-5 shadow-sm">
          <Link href={`/jobs/${j.id}/apply`} className="text-lg font-semibold">{j.title}</Link>
          <p className="text-sm text-slate-500">{j.company.name} · {j.location}{j.remote ? " · Remote" : ""}</p>
        </li>
      ))}
    </ul>
  );
}
