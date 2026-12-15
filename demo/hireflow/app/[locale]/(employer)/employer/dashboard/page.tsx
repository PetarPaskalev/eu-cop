import { setRequestLocale } from "next-intl/server";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { Link } from "@/i18n/routing";

export default async function EmployerDashboard({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const user = await requireUser();
  const membership = await db.companyMember.findFirstOrThrow({ where: { userId: user.id }, include: { company: true } });
  const jobs = await db.job.findMany({
    where: { companyId: membership.companyId },
    include: { _count: { select: { applications: true } } },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{membership.company.name}</h1>
        <Link href="/employer/jobs/new" className="btn-primary">New job</Link>
      </div>
      <table className="w-full rounded-xl bg-white text-sm shadow-sm">
        <thead><tr className="text-left text-slate-500"><th className="p-3">Job</th><th>Applicants</th><th>Auto-screening</th><th /></tr></thead>
        <tbody>
          {jobs.map((j) => (
            <tr key={j.id} className="border-t">
              <td className="p-3 font-medium">{j.title}</td>
              <td>{j._count.applications}</td>
              <td>{j.autoRejectEnabled ? `On (< ${j.autoRejectBelow})` : "Off"}</td>
              <td><Link href={`/employer/jobs/${j.id}/candidates`}>Candidates →</Link></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
