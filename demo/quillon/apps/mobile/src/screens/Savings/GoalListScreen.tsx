import React, { useCallback } from "react";
import { FlatList, RefreshControl, View } from "react-native";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { listGoals, type Goal } from "../../api/savings";
import { ListRow } from "../../components/ListRow";
import { EmptyState } from "../../components/EmptyState";
import { MoneyText } from "../../components/MoneyText";
import { StatusPill } from "../../components/StatusPill";
import type { AppStackParamList } from "../../navigation/types";

type Props = NativeStackScreenProps<AppStackParamList, "GoalList">;

export function GoalListScreen({ navigation }: Props) {
  const { t, i18n } = useTranslation("savings");
  const query = useInfiniteQuery({
    queryKey: ["savings", "goals"],
    queryFn: ({ pageParam }) => listGoals({ cursor: pageParam ?? undefined, limit: 25 }),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.next_cursor,
  });
  const items = query.data?.pages.flatMap((p) => p.items) ?? [];

  const renderItem = useCallback(
    ({ item }: { item: Goal }) => (
      <ListRow
        title={String(item.name ?? "")}
        subtitle={undefined}
        right={<MoneyText cents={item.target_cents} currency={"currency" in item ? (item as { currency: string }).currency : "EUR"} />}
        onPress={() => navigation.navigate("GoalDetail", { id: item.id })}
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
        ListEmptyComponent={query.isLoading ? null : <EmptyState title={t("goal.empty")} />}
      />
    </View>
  );
}
