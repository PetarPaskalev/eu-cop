import { View, Text, StyleSheet } from "react-native";
import { useTranslation } from "react-i18next";
import { PrimaryButton, Illustration } from "../../components/ui";
import type { TeenStackScreenProps } from "../../navigation/types";

export function TeenWelcome({ navigation }: TeenStackScreenProps<"TeenWelcome">) {
  const { t } = useTranslation("teen");
  return (
    <View style={styles.root}>
      <Illustration name="teen-card" />
      <Text style={styles.title}>{t("welcome.title")}</Text>
      <Text style={styles.body}>{t("welcome.body")}</Text>
      <PrimaryButton title={t("welcome.cta")} onPress={() => navigation.navigate("TeenSignup")} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, padding: 24, justifyContent: "center", gap: 16 },
  title: { fontSize: 28, fontWeight: "700" },
  body: { fontSize: 16, lineHeight: 22, color: "#4b5563" },
});
