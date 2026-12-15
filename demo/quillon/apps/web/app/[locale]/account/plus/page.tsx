import { getTranslations, setRequestLocale } from "next-intl/server";
import { Button, Card, Stat } from "@quillon/ui";
import { requireSession } from "@/lib/auth";
import { billing } from "@/lib/api/billing-plus";
import { OpenQuillButton } from "@/components/quill/OpenQuillButton";

export default async function ManagePlusPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("billing.manage");
  const session = await requireSession(locale);
  const sub = await billing.subscription(session.token);

  return (
    <main className="account-plus">
      <h1>{t("title")}</h1>
      <Card>
        <Stat label={t("status")} value={t(`statuses.${sub.status}`)} />
        <Stat label={t("price")} value={`${sub.monthlyPriceEur.toFixed(2)} EUR`} />
        <Stat label={t("renews")} value={new Date(sub.currentPeriodEnd).toLocaleDateString(locale)} />
      </Card>
      <Card title={t("changeTitle")}>
        <Button variant="secondary" formAction={`/api/plus/pause`}>
          {t("pause")}
        </Button>
        <p className="hint">{t("cancelHint")}</p>
        <OpenQuillButton prompt={t("cancelPrompt")} variant="link">
          {t("talkToQuill")}
        </OpenQuillButton>
      </Card>
    </main>
  );
}
