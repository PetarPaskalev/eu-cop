import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

export function MoneyText({ cents, currency }: { cents: number; currency: string }) {
  const { i18n } = useTranslation();
  const text = new Intl.NumberFormat(i18n.language, { style: "currency", currency }).format(cents / 100);
  return <Text style={[styles.amount, cents < 0 && styles.negative]}>{text}</Text>;
}

const styles = StyleSheet.create({
  amount: { fontVariant: ["tabular-nums"], fontSize: 15, color: "#14161a" },
  negative: { color: "#c42b1c" },
});
