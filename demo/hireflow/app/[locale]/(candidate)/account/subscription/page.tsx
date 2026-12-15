import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { site } from "@/config/site";

export default async function SubscriptionPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("subscription");
  const format = await getFormatter();
  const user = await requireUser();
  const sub = await db.candidateSubscription.findUnique({ where: { userId: user.id } });
  if (!sub) return <p>HireFlow Free</p>;

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <h1 className="text-3xl font-bold">{t("title")}</h1>
      <dl className="rounded-xl bg-white p-6 shadow-sm">
        <dt className="text-sm text-slate-500">{t("status")}</dt>
        <dd className="font-medium">Premium · {sub.status}</dd>
        <dd className="mt-2 text-sm">
          {sub.autoRenew
            ? t("renews", { date: format.dateTime(sub.introEndsAt, { dateStyle: "long" }) })
            : t("introEnds", { date: format.dateTime(sub.introEndsAt, { dateStyle: "long" }) })}
        </dd>
      </dl>
      <p className="text-sm text-slate-600">{t("cancelHelp", { email: site.supportEmail })}</p>
      <p className="text-xs text-slate-400">{t("noRefunds")}</p>
    </div>
  );
}
