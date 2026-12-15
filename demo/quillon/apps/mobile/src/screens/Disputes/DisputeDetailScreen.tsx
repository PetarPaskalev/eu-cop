import React from "react";
import { ScrollView, ActivityIndicator } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { getDispute } from "../../api/disputes";
import { DetailRow } from "../../components/DetailRow";
import { ErrorView } from "../../components/ErrorView";
import { MoneyText } from "../../components/MoneyText";
import type { AppStackParamList } from "../../navigation/types";

type Props = NativeStackScreenProps<AppStackParamList, "DisputeDetail">;

export function DisputeDetailScreen({ route }: Props) {
  const { t, i18n } = useTranslation("disputes");
  const { data: item, isLoading, error, refetch } = useQuery({ queryKey: ["disputes", "disputes", route.params.id], queryFn: () => getDispute(route.params.id) });
  if (isLoading) return <ActivityIndicator style={{ marginTop: 48 }} />;
  if (error || !item) return <ErrorView onRetry={() => refetch()} />;
  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 8 }}>
        <DetailRow label={t("fields.reason")} value={t(`options.reason.${item.reason}`, { defaultValue: String(item.reason) })} />
        <DetailRow label={t("fields.amount_cents")} value={<MoneyText cents={item.amount_cents} currency={"currency" in item ? String((item as { currency?: string }).currency ?? "EUR") : "EUR"} />} />
        <DetailRow label={t("fields.currency")} value={String(item.currency ?? "—")} />
        <DetailRow label={t("fields.opened_at")} value={item.opened_at ? new Date(item.opened_at).toLocaleString(i18n.language) : "—"} />
        <DetailRow label={t("fields.status")} value={t(`options.status.${item.status}`, { defaultValue: String(item.status) })} />
    </ScrollView>
  );
}
