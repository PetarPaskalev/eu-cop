import React from "react";
import { ScrollView, ActivityIndicator } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { getCard } from "../../api/cards";
import { DetailRow } from "../../components/DetailRow";
import { ErrorView } from "../../components/ErrorView";
import { MoneyText } from "../../components/MoneyText";
import type { AppStackParamList } from "../../navigation/types";

type Props = NativeStackScreenProps<AppStackParamList, "CardDetail">;

export function CardDetailScreen({ route }: Props) {
  const { t, i18n } = useTranslation("cards");
  const { data: item, isLoading, error, refetch } = useQuery({ queryKey: ["cards", "cards", route.params.id], queryFn: () => getCard(route.params.id) });
  if (isLoading) return <ActivityIndicator style={{ marginTop: 48 }} />;
  if (error || !item) return <ErrorView onRetry={() => refetch()} />;
  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 8 }}>
        <DetailRow label={t("fields.product")} value={t(`options.product.${item.product}`, { defaultValue: String(item.product) })} />
        <DetailRow label={t("fields.last4")} value={String(item.last4 ?? "—")} />
        <DetailRow label={t("fields.expiry_month")} value={String(item.expiry_month ?? "—")} />
        <DetailRow label={t("fields.expiry_year")} value={String(item.expiry_year ?? "—")} />
        <DetailRow label={t("fields.network")} value={t(`options.network.${item.network}`, { defaultValue: String(item.network) })} />
        <DetailRow label={t("fields.status")} value={t(`options.status.${item.status}`, { defaultValue: String(item.status) })} />
    </ScrollView>
  );
}
