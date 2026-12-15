import React from "react";
import { StyleSheet, Text, View } from "react-native";

export function EmptyState({ title, action }: { title: string; action?: React.ReactNode }) {
  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>{title}</Text>
      {action}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: "center", padding: 32, gap: 12 },
  title: { fontSize: 15, color: "#5b6270", textAlign: "center" },
});
