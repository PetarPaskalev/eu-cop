import React, { useCallback } from "react";
import { FlatList, RefreshControl, View } from "react-native";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { listRedemptions, type Redemption } from "../../api/rewards";
import { ListRow } from "../../components/ListRow";
import { EmptyState } from "../../components/EmptyState";
import { MoneyText } from "../../components/MoneyText";
import { StatusPill } from "../../components/StatusPill";
import type { AppStackParamList } from "../../navigation/types";

type Props = NativeStackScreenProps<AppStackParamList, "RedemptionList">;

export function RedemptionListScreen({ navigation }: Props) {
  const { t, i18n } = useTranslation("rewards");
  const query = useInfiniteQuery({
    queryKey: ["rewards", "redemptions"],
    queryFn: ({ pageParam }) => listRedemptions({ cursor: pageParam ?? undefined, limit: 25 }),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.next_cursor,
  });
  const items = query.data?.pages.flatMap((p) => p.items) ?? [];

  const renderItem = useCallback(
    ({ item }: { item: Redemption }) => (
      <ListRow
        title={String(item.status ?? "")}
        subtitle={undefined}
        right={<MoneyText cents={item.amount_cents} currency={"currency" in item ? (item as { currency: string }).currency : "EUR"} />}
        onPress={() => navigation.navigate("RedemptionDetail", { id: item.id })}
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
        ListEmptyComponent={query.isLoading ? null : <EmptyState title={t("redemption.empty")} />}
      />
    </View>
  );
}
