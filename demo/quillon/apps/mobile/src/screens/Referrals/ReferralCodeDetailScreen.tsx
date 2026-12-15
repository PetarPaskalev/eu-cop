import React from "react";
import { ScrollView, ActivityIndicator } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { getReferralCode } from "../../api/referrals";
import { DetailRow } from "../../components/DetailRow";
import { ErrorView } from "../../components/ErrorView";
import { MoneyText } from "../../components/MoneyText";
import type { AppStackParamList } from "../../navigation/types";

type Props = NativeStackScreenProps<AppStackParamList, "ReferralCodeDetail">;

export function ReferralCodeDetailScreen({ route }: Props) {
  const { t, i18n } = useTranslation("rewards");
  const { data: item, isLoading, error, refetch } = useQuery({ queryKey: ["referrals", "referral-codes", route.params.id], queryFn: () => getReferralCode(route.params.id) });
  if (isLoading) return <ActivityIndicator style={{ marginTop: 48 }} />;
  if (error || !item) return <ErrorView onRetry={() => refetch()} />;
  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 8 }}>
        <DetailRow label={t("fields.code")} value={String(item.code ?? "—")} />
        <DetailRow label={t("fields.max_uses")} value={String(item.max_uses ?? "—")} />
        <DetailRow label={t("fields.uses")} value={String(item.uses ?? "—")} />
        <DetailRow label={t("fields.expires_on")} value={item.expires_on ? new Date(item.expires_on).toLocaleString(i18n.language) : "—"} />
        <DetailRow label={t("fields.status")} value={t(`options.status.${item.status}`, { defaultValue: String(item.status) })} />
    </ScrollView>
  );
}
