import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { getDevice } from "@/lib/api/accounts";
import { DeviceForm } from "@/components/settings/DeviceForm";

export default async function DeviceDetailPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { id } = await params;
  const t = await getTranslations("settings");
  const row = await getDevice(id).catch(() => null);
  if (!row) notFound();
  return (
    <main className="q-page">
      <h1>{t("device.details")}</h1>
      <DeviceForm initial={row} />
    </main>
  );
}
