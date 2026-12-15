import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

export function StatusPill({ status }: { status: string }) {
  const { t } = useTranslation("common");
  return (
    <View style={styles.pill}>
      <Text style={styles.text}>{t(`status.${status}`, { defaultValue: status })}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3, backgroundColor: "#f4f5f7" },
  text: { fontSize: 12, color: "#5b6270" },
});
