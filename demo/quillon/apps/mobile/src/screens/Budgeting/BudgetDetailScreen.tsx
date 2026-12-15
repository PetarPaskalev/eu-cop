import React from "react";
import { ScrollView, ActivityIndicator } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { getBudget } from "../../api/budgeting";
import { DetailRow } from "../../components/DetailRow";
import { ErrorView } from "../../components/ErrorView";
import { MoneyText } from "../../components/MoneyText";
import type { AppStackParamList } from "../../navigation/types";

type Props = NativeStackScreenProps<AppStackParamList, "BudgetDetail">;

export function BudgetDetailScreen({ route }: Props) {
  const { t, i18n } = useTranslation("budgeting");
  const { data: item, isLoading, error, refetch } = useQuery({ queryKey: ["budgeting", "budgets", route.params.id], queryFn: () => getBudget(route.params.id) });
  if (isLoading) return <ActivityIndicator style={{ marginTop: 48 }} />;
  if (error || !item) return <ErrorView onRetry={() => refetch()} />;
  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 8 }}>
        <DetailRow label={t("fields.month")} value={String(item.month ?? "—")} />
        <DetailRow label={t("fields.total_cents")} value={<MoneyText cents={item.total_cents} currency={"currency" in item ? String((item as { currency?: string }).currency ?? "EUR") : "EUR"} />} />
        <DetailRow label={t("fields.currency")} value={String(item.currency ?? "—")} />
        <DetailRow label={t("fields.rollover")} value={item.rollover ? t("common:yes") : t("common:no")} />
        <DetailRow label={t("fields.status")} value={t(`options.status.${item.status}`, { defaultValue: String(item.status) })} />
    </ScrollView>
  );
}
