import { getTranslations, setRequestLocale } from "next-intl/server";
import { listDevices } from "@/lib/api/accounts";
import { DeviceTable } from "@/components/settings/DeviceTable";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "settings" });
  return { title: t("device.title") };
}

async function loadMoreDevices(cursor: string) {
  "use server";
  return listDevices({ cursor, limit: "20" });
}
export default async function SettingsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("settings");
  const [devices] = await Promise.all([
    listDevices({ limit: "20" }),
  ]);

  return (
    <main className="q-page">
      <header className="q-page__header">
        <h1>{t("device.title")}</h1>
      </header>
      <section aria-labelledby="settings-devices">
        <h2 id="settings-devices">{t("device.title")}</h2>
        <DeviceTable initial={devices.items} nextCursor={devices.next_cursor} onLoadMore={loadMoreDevices} />
      </section>
    </main>
  );
}
