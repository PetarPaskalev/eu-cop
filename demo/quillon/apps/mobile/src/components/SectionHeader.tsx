import React from "react";
import { StyleSheet, Text, View } from "react-native";

export function SectionHeader({ title }: { title: string }) {
  return <Text style={styles.header} accessibilityRole="header">{title}</Text>;
}

const styles = StyleSheet.create({
  header: { fontSize: 13, textTransform: "uppercase", letterSpacing: 0.6, color: "#5b6270", paddingHorizontal: 16, paddingTop: 20, paddingBottom: 6 },
});
