"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { isValidVatFormat } from "@/lib/validation/vat";
import { MARKETS } from "@/config/markets";

export function EmployerSignupForm() {
  const t = useTranslations("employerSignup");
  const [vat, setVat] = useState("");
  const [authority, setAuthority] = useState(false);
  const [dpa, setDpa] = useState(false);
  const vatError = vat && !isValidVatFormat(vat) ? t("vatInvalid") : null;

  async function onSubmit(form: FormData) {
    const res = await fetch("/api/employer/signup", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        companyName: form.get("companyName"),
        legalName: form.get("legalName"),
        vatId: vat,
        country: form.get("country"),
        billingEmail: form.get("billingEmail"),
        billingAddress: form.get("billingAddress"),
        seats: Number(form.get("seats")),
        authority,
        dpa,
      }),
    });
    if (res.ok) window.location.href = "/employer/dashboard";
  }

  return (
    <form action={onSubmit} className="grid gap-4 md:grid-cols-2">
      <label><span className="label">{t("companyName")}</span><input name="companyName" required className="input" /></label>
      <label><span className="label">{t("legalName")}</span><input name="legalName" required className="input" /></label>
      <label>
        <span className="label">{t("vatId")}</span>
        <input name="vatId" required className="input" value={vat} onChange={(e) => setVat(e.target.value)} />
        {vatError && <span className="error">{vatError}</span>}
      </label>
      <label>
        <span className="label">{t("country")}</span>
        <select name="country" className="input">{MARKETS.map((c) => <option key={c}>{c}</option>)}</select>
      </label>
      <label><span className="label">{t("billingEmail")}</span><input name="billingEmail" type="email" required className="input" /></label>
      <label><span className="label">{t("billingAddress")}</span><input name="billingAddress" required className="input" /></label>
      <label><span className="label">{t("seats")}</span><input name="seats" type="number" min={1} defaultValue={3} className="input" /></label>
      <div className="md:col-span-2 space-y-2 text-sm">
        <label className="flex gap-2">
          <input type="checkbox" required checked={authority} onChange={(e) => setAuthority(e.target.checked)} />
          {t("authority")}
        </label>
        <label className="flex gap-2">
          <input type="checkbox" required checked={dpa} onChange={(e) => setDpa(e.target.checked)} />
          <a href="/legal/dpa" className="underline">{t("dpa")}</a>
        </label>
      </div>
      <button className="btn-primary md:col-span-2" disabled={!!vatError} type="submit">{t("submit")}</button>
    </form>
  );
}
