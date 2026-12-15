"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { isValidMobile } from "@/lib/validation/phone";
import { isValidNlPostcode } from "@/lib/validation/postcode";
import { isValidEgn } from "@/lib/validation/egn";

export type PersonalDetails = {
  phone: string;
  country: string;
  postcode?: string;
  egn?: string;
  talentPool: boolean;
};

export function PersonalDetailsForm(props: {
  initial: Partial<PersonalDetails>;
  onChange: (v: PersonalDetails, valid: boolean) => void;
}) {
  const t = useTranslations("apply");
  const [v, setV] = useState<PersonalDetails>({
    phone: props.initial.phone ?? "",
    country: props.initial.country ?? "NL",
    postcode: props.initial.postcode ?? "",
    egn: props.initial.egn ?? "",
    talentPool: props.initial.talentPool ?? false,
  });

  const errors = {
    phone: v.phone && !isValidMobile(v.phone, v.country) ? t("phoneInvalid") : null,
    postcode: v.country === "NL" && v.postcode && !isValidNlPostcode(v.postcode) ? t("postcodeInvalid") : null,
    egn: v.country === "BG" && (!v.egn || !isValidEgn(v.egn)) ? t("egnInvalid") : null,
  };

  function update(patch: Partial<PersonalDetails>) {
    const next = { ...v, ...patch };
    setV(next);
    props.onChange(next, !Object.values(errors).some(Boolean));
  }

  return (
    <fieldset className="space-y-4">
      <legend className="font-semibold">{t("personalDetails")}</legend>

      <label className="block">
        <span className="label">{t("phone")}</span>
        <input className="input" type="tel" value={v.phone} onChange={(e) => update({ phone: e.target.value })} />
        {errors.phone && <span className="error">{errors.phone}</span>}
      </label>

      {v.country === "NL" && (
        <label className="block">
          <span className="label">{t("postcode")}</span>
          <input className="input" value={v.postcode} onChange={(e) => update({ postcode: e.target.value })} />
          {errors.postcode && <span className="error">{errors.postcode}</span>}
        </label>
      )}

      {v.country === "BG" && (
        <label className="block">
          <span className="label">{t("egn")} *</span>
          <input className="input" inputMode="numeric" maxLength={10} required value={v.egn} onChange={(e) => update({ egn: e.target.value })} />
          <span className="hint">{t("egnHint")}</span>
          {errors.egn && <span className="error">{errors.egn}</span>}
        </label>
      )}

      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" checked={v.talentPool} onChange={(e) => update({ talentPool: e.target.checked })} />
        {t("talentPool")}
      </label>
    </fieldset>
  );
}
