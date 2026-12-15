import React, { useCallback } from "react";
import { FlatList, RefreshControl, View } from "react-native";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { listPolicies, type Policy } from "../../api/insurancePolicies";
import { ListRow } from "../../components/ListRow";
import { EmptyState } from "../../components/EmptyState";
import { MoneyText } from "../../components/MoneyText";
import { StatusPill } from "../../components/StatusPill";
import type { AppStackParamList } from "../../navigation/types";

type Props = NativeStackScreenProps<AppStackParamList, "PolicyList">;

export function PolicyListScreen({ navigation }: Props) {
  const { t, i18n } = useTranslation("insurance");
  const query = useInfiniteQuery({
    queryKey: ["insurance-policies", "policies"],
    queryFn: ({ pageParam }) => listPolicies({ cursor: pageParam ?? undefined, limit: 25 }),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.next_cursor,
  });
  const items = query.data?.pages.flatMap((p) => p.items) ?? [];

  const renderItem = useCallback(
    ({ item }: { item: Policy }) => (
      <ListRow
        title={String(item.policy_number ?? "")}
        subtitle={new Date(item.starts_on).toLocaleDateString(i18n.language)}
        right={<MoneyText cents={item.premium_cents} currency={"currency" in item ? (item as { currency: string }).currency : "EUR"} />}
        onPress={() => navigation.navigate("PolicyDetail", { id: item.id })}
      />
    ),
    [navigation, i18n.language],
  );

  return (
    <View style={{ flex: 1 }}>
      <FlatList
        data={items}
        keyExtractor={(i) => i.id}
        renderItem={renderItem}
        onEndReachedThreshold={0.4}
        onEndReached={() => query.hasNextPage && !query.isFetchingNextPage && query.fetchNextPage()}
        refreshControl={<RefreshControl refreshing={query.isRefetching} onRefresh={() => query.refetch()} />}
        ListEmptyComponent={query.isLoading ? null : <EmptyState title={t("policy.empty")} />}
      />
    </View>
  );
}
