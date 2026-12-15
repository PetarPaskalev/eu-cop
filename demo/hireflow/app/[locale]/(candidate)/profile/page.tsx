import { getTranslations, setRequestLocale } from "next-intl/server";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";

export default async function ProfilePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("profile");
  const user = await requireUser();
  const profile = await db.candidateProfile.findUnique({ where: { userId: user.id } });
  if (!profile) return null;

  const publicUrl = `https://hireflow.eu/p/${profile.handle}`;

  return (
    <div className="mx-auto max-w-2xl space-y-10">
      <h1 className="text-3xl font-bold">{t("title")}</h1>

      <section className="rounded-xl bg-white p-6 shadow-sm">
        <form action="/api/me/profile" method="post" className="flex items-start gap-3">
          <input type="checkbox" name="isPublic" defaultChecked={profile.isPublic} />
          <div>
            <p className="font-medium">{t("public")}</p>
            <p className="text-sm text-slate-500">{t("publicHint")}</p>
            {profile.isPublic && <code className="mt-2 block text-sm">{publicUrl}</code>}
          </div>
        </form>
      </section>

      <section className="rounded-xl bg-white p-6 shadow-sm">
        <h2 className="font-semibold">{t("export")}</h2>
        <p className="text-sm text-slate-500">{t("exportHint")}</p>
        <a href="/api/me/export" download className="btn-secondary mt-4 inline-block">{t("export")}</a>
      </section>

      <form action="/api/me/delete" method="post">
        <button className="text-sm text-rose-600 underline">{t("delete")}</button>
      </form>
    </div>
  );
}
