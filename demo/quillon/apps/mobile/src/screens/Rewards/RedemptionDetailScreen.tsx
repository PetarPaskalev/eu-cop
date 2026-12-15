import React from "react";
import { ScrollView, ActivityIndicator } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { getRedemption } from "../../api/rewards";
import { DetailRow } from "../../components/DetailRow";
import { ErrorView } from "../../components/ErrorView";
import { MoneyText } from "../../components/MoneyText";
import type { AppStackParamList } from "../../navigation/types";

type Props = NativeStackScreenProps<AppStackParamList, "RedemptionDetail">;

export function RedemptionDetailScreen({ route }: Props) {
  const { t, i18n } = useTranslation("rewards");
  const { data: item, isLoading, error, refetch } = useQuery({ queryKey: ["rewards", "redemptions", route.params.id], queryFn: () => getRedemption(route.params.id) });
  if (isLoading) return <ActivityIndicator style={{ marginTop: 48 }} />;
  if (error || !item) return <ErrorView onRetry={() => refetch()} />;
  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 8 }}>
        <DetailRow label={t("fields.amount_cents")} value={<MoneyText cents={item.amount_cents} currency={"currency" in item ? String((item as { currency?: string }).currency ?? "EUR") : "EUR"} />} />
        <DetailRow label={t("fields.credited_at")} value={item.credited_at ? new Date(item.credited_at).toLocaleString(i18n.language) : "—"} />
        <DetailRow label={t("fields.status")} value={t(`options.status.${item.status}`, { defaultValue: String(item.status) })} />
    </ScrollView>
  );
}
