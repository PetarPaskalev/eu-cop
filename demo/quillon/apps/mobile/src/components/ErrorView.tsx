import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

export function ErrorView({ onRetry }: { onRetry: () => void }) {
  const { t } = useTranslation("errors");
  return (
    <View style={styles.wrap}>
      <Text style={styles.text}>{t("generic")}</Text>
      <Pressable onPress={onRetry} accessibilityRole="button" style={styles.button}>
        <Text style={styles.buttonText}>{t("common:actions.retry")}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: "center", padding: 32, gap: 16 },
  text: { color: "#14161a", textAlign: "center" },
  button: { backgroundColor: "#2f4bff", borderRadius: 10, paddingHorizontal: 20, paddingVertical: 10 },
  buttonText: { color: "#fff", fontWeight: "600" },
});
