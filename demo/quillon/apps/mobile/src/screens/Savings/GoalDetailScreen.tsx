import React from "react";
import { ScrollView, ActivityIndicator } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { getGoal } from "../../api/savings";
import { DetailRow } from "../../components/DetailRow";
import { ErrorView } from "../../components/ErrorView";
import { MoneyText } from "../../components/MoneyText";
import type { AppStackParamList } from "../../navigation/types";

type Props = NativeStackScreenProps<AppStackParamList, "GoalDetail">;

export function GoalDetailScreen({ route }: Props) {
  const { t, i18n } = useTranslation("savings");
  const { data: item, isLoading, error, refetch } = useQuery({ queryKey: ["savings", "goals", route.params.id], queryFn: () => getGoal(route.params.id) });
  if (isLoading) return <ActivityIndicator style={{ marginTop: 48 }} />;
  if (error || !item) return <ErrorView onRetry={() => refetch()} />;
  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 8 }}>
        <DetailRow label={t("fields.name")} value={String(item.name ?? "—")} />
        <DetailRow label={t("fields.target_cents")} value={<MoneyText cents={item.target_cents} currency={"currency" in item ? String((item as { currency?: string }).currency ?? "EUR") : "EUR"} />} />
        <DetailRow label={t("fields.saved_cents")} value={<MoneyText cents={item.saved_cents} currency={"currency" in item ? String((item as { currency?: string }).currency ?? "EUR") : "EUR"} />} />
        <DetailRow label={t("fields.currency")} value={String(item.currency ?? "—")} />
        <DetailRow label={t("fields.target_date")} value={item.target_date ? new Date(item.target_date).toLocaleString(i18n.language) : "—"} />
        <DetailRow label={t("fields.status")} value={t(`options.status.${item.status}`, { defaultValue: String(item.status) })} />
    </ScrollView>
  );
}
