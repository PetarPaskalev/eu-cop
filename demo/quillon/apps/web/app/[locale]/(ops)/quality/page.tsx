import { getTranslations } from "next-intl/server";
import { requireOpsRole } from "@/lib/ops/auth";
import { CoachingSignalsGrid } from "@/components/ops/CoachingSignalsGrid";
import { TeamPicker } from "@/components/ops/TeamPicker";

export default async function QualityPage({ searchParams }: { searchParams: Promise<{ team?: string; from?: string; to?: string }> }) {
  await requireOpsRole("care_team_lead");
  const t = await getTranslations("ops");
  const { team = "care-leipzig", from, to } = await searchParams;
  const end = to ?? new Date().toISOString().slice(0, 10);
  const start = from ?? new Date(Date.now() - 13 * 864e5).toISOString().slice(0, 10);
  return (
    <main className="ops-page">
      <h1>{t("quality.title")}</h1>
      <TeamPicker value={team} />
      <CoachingSignalsGrid team={team} from={start} to={end} />
    </main>
  );
}
