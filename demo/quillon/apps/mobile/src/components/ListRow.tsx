import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

export function ListRow({ title, subtitle, right, onPress }: { title: string; subtitle?: string; right?: React.ReactNode; onPress?: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.row, pressed && styles.pressed]} accessibilityRole="button">
      <View style={{ flex: 1 }}>
        <Text style={styles.title} numberOfLines={1}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
      {right}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 12, gap: 12 },
  pressed: { opacity: 0.6 },
  title: { fontSize: 16, fontWeight: "500", color: "#14161a" },
  subtitle: { fontSize: 13, color: "#5b6270", marginTop: 2 },
});
