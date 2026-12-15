import { getTranslations, setRequestLocale } from "next-intl/server";
import { db } from "@/lib/db";
import { requireRecruiter } from "@/lib/auth";

export default async function JobSettingsPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("employer");
  const job = await db.job.findUniqueOrThrow({ where: { id } });
  await requireRecruiter(job.companyId);

  return (
    <form action={`/api/jobs/${id}/settings`} method="post" className="max-w-xl space-y-6 rounded-xl bg-white p-6 shadow-sm">
      <h1 className="text-xl font-bold">{job.title}: screening</h1>
      <label className="flex items-start gap-3">
        <input type="checkbox" name="autoRejectEnabled" defaultChecked={job.autoRejectEnabled} />
        <span>{t("autoRejectToggle")}</span>
      </label>
      <label className="block">
        <span className="label">{t("autoRejectThreshold")}: {job.autoRejectBelow}</span>
        <input type="range" name="autoRejectBelow" min={0} max={90} step={5} defaultValue={job.autoRejectBelow} className="w-full" />
      </label>
      <button className="btn-primary">Save</button>
    </form>
  );
}
