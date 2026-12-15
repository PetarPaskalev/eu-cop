import React from "react";
import { ScrollView, ActivityIndicator } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { getStatement } from "../../api/statements";
import { DetailRow } from "../../components/DetailRow";
import { ErrorView } from "../../components/ErrorView";
import { MoneyText } from "../../components/MoneyText";
import type { AppStackParamList } from "../../navigation/types";

type Props = NativeStackScreenProps<AppStackParamList, "StatementDetail">;

export function StatementDetailScreen({ route }: Props) {
  const { t, i18n } = useTranslation("statements");
  const { data: item, isLoading, error, refetch } = useQuery({ queryKey: ["statements", "statements", route.params.id], queryFn: () => getStatement(route.params.id) });
  if (isLoading) return <ActivityIndicator style={{ marginTop: 48 }} />;
  if (error || !item) return <ErrorView onRetry={() => refetch()} />;
  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 8 }}>
        <DetailRow label={t("fields.period_start")} value={item.period_start ? new Date(item.period_start).toLocaleString(i18n.language) : "—"} />
        <DetailRow label={t("fields.period_end")} value={item.period_end ? new Date(item.period_end).toLocaleString(i18n.language) : "—"} />
        <DetailRow label={t("fields.opening_cents")} value={<MoneyText cents={item.opening_cents} currency={"currency" in item ? String((item as { currency?: string }).currency ?? "EUR") : "EUR"} />} />
        <DetailRow label={t("fields.closing_cents")} value={<MoneyText cents={item.closing_cents} currency={"currency" in item ? String((item as { currency?: string }).currency ?? "EUR") : "EUR"} />} />
        <DetailRow label={t("fields.currency")} value={String(item.currency ?? "—")} />
        <DetailRow label={t("fields.status")} value={t(`options.status.${item.status}`, { defaultValue: String(item.status) })} />
    </ScrollView>
  );
}
