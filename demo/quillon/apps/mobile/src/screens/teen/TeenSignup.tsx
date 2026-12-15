import { useState } from "react";
import { ScrollView, Text, StyleSheet } from "react-native";
import { useTranslation } from "react-i18next";
import { Checkbox, DateField, PrimaryButton, TextField } from "../../components/ui";
import { api } from "../../api/accounts";
import { useMarket } from "../../hooks/useMarket";
import type { TeenStackScreenProps } from "../../navigation/types";

const MIN_AGE = 13;

export function TeenSignup({ navigation }: TeenStackScreenProps<"TeenSignup">) {
  const { t } = useTranslation("teen");
  const market = useMarket();
  const [form, setForm] = useState({ firstName: "", lastName: "", dateOfBirth: "", email: "", phoneE164: "", parentEmail: "" });
  const [agree, setAgree] = useState(false);
  const set = (k: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [k]: v }));

  async function submit() {
    await api.teenSignup({ ...form, country: market.code, acceptsTerms: agree, acceptsPrivacy: agree, parentEmail: form.parentEmail || undefined });
    navigation.replace("TeenCardReady");
  }

  return (
    <ScrollView contentContainerStyle={styles.root}>
      <Text style={styles.title}>{t("signup.title")}</Text>
      <TextField label={t("signup.firstName")} value={form.firstName} onChangeText={set("firstName")} />
      <TextField label={t("signup.lastName")} value={form.lastName} onChangeText={set("lastName")} />
      <DateField label={t("signup.dateOfBirth")} value={form.dateOfBirth} onChange={set("dateOfBirth")} minAgeYears={MIN_AGE} />
      <TextField label={t("signup.email")} value={form.email} onChangeText={set("email")} keyboardType="email-address" />
      <TextField label={t("signup.phone")} value={form.phoneE164} onChangeText={set("phoneE164")} keyboardType="phone-pad" />
      <TextField label={t("signup.parentEmailOptional")} value={form.parentEmail} onChangeText={set("parentEmail")} keyboardType="email-address" />
      <Checkbox checked={agree} onChange={setAgree} label={t("signup.consent")} />
      <PrimaryButton title={t("signup.cta")} disabled={!agree} onPress={submit} />
      <Text style={styles.hint}>{t("signup.parentHint")}</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { padding: 24, gap: 12 },
  title: { fontSize: 24, fontWeight: "700" },
  hint: { fontSize: 13, color: "#6b7280" },
});
