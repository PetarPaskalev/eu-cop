import React from "react";
import { StyleSheet, Text, View } from "react-native";

export function DetailRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      {typeof value === "string" || typeof value === "number" ? <Text style={styles.value}>{value}</Text> : value}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: "#dfe2e8" },
  label: { color: "#5b6270" },
  value: { color: "#14161a", fontWeight: "500" },
});
