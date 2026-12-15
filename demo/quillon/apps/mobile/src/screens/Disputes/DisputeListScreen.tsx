import React, { useCallback } from "react";
import { FlatList, RefreshControl, View } from "react-native";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { listDisputes, type Dispute } from "../../api/disputes";
import { ListRow } from "../../components/ListRow";
import { EmptyState } from "../../components/EmptyState";
import { MoneyText } from "../../components/MoneyText";
import { StatusPill } from "../../components/StatusPill";
import type { AppStackParamList } from "../../navigation/types";

type Props = NativeStackScreenProps<AppStackParamList, "DisputeList">;

export function DisputeListScreen({ navigation }: Props) {
  const { t, i18n } = useTranslation("disputes");
  const query = useInfiniteQuery({
    queryKey: ["disputes", "disputes"],
    queryFn: ({ pageParam }) => listDisputes({ cursor: pageParam ?? undefined, limit: 25 }),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.next_cursor,
  });
  const items = query.data?.pages.flatMap((p) => p.items) ?? [];

  const renderItem = useCallback(
    ({ item }: { item: Dispute }) => (
      <ListRow
        title={String(item.status ?? "")}
        subtitle={new Date(item.opened_at).toLocaleDateString(i18n.language)}
        right={<MoneyText cents={item.amount_cents} currency={"currency" in item ? (item as { currency: string }).currency : "EUR"} />}
        onPress={() => navigation.navigate("DisputeDetail", { id: item.id })}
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
        ListEmptyComponent={query.isLoading ? null : <EmptyState title={t("dispute.empty")} />}
      />
    </View>
  );
}
