import { View, Text } from "react-native";
import { useTranslation } from "react-i18next";
import { PrimaryButton, CardPreview } from "../../components/ui";
import type { TeenStackScreenProps } from "../../navigation/types";

export function TeenCardReady({ navigation }: TeenStackScreenProps<"TeenCardReady">) {
  const { t } = useTranslation("teen");
  return (
    <View style={{ flex: 1, padding: 24, gap: 16, justifyContent: "center" }}>
      <CardPreview variant="teen" />
      <Text style={{ fontSize: 22, fontWeight: "700" }}>{t("ready.title")}</Text>
      <Text>{t("ready.body")}</Text>
      <PrimaryButton title={t("ready.cta")} onPress={() => navigation.getParent()?.navigate("Home")} />
    </View>
  );
}
