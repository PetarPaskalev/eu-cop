"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { isEligibleStudent, studentBirthYearOptions } from "@/lib/age";
import { MARKETS } from "@/config/markets";

export function StudentSignupForm() {
  const t = useTranslations("students");
  const years = studentBirthYearOptions();
  const [birthYear, setBirthYear] = useState<number>(years[2]);
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(form: FormData) {
    if (!isEligibleStudent(birthYear)) {
      setError(t("tooYoung"));
      return;
    }
    const res = await fetch("/api/students/signup", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        email: form.get("email"),
        firstName: form.get("firstName"),
        lastName: form.get("lastName"),
        city: form.get("city"),
        country: form.get("country"),
        school: form.get("school"),
        availability: form.getAll("availability"),
        birthYear,
        consent,
      }),
    });
    if (res.ok) window.location.href = "/signup?check-email=1";
    else setError((await res.json()).error);
  }

  return (
    <form action={onSubmit} className="space-y-4">
      <input name="email" type="email" required className="input" placeholder="Email" />
      <div className="grid grid-cols-2 gap-3">
        <input name="firstName" required className="input" />
        <input name="lastName" required className="input" />
      </div>
      <label className="block">
        <span className="label">{t("birthYear")}</span>
        <select className="input" value={birthYear} onChange={(e) => setBirthYear(Number(e.target.value))}>
          {years.map((y) => <option key={y} value={y}>{y}</option>)}
        </select>
      </label>
      <div className="grid grid-cols-[2fr_1fr] gap-3">
        <label className="block"><span className="label">{t("city")}</span><input name="city" required className="input" /></label>
        <label className="block">
          <span className="label">&nbsp;</span>
          <select name="country" className="input">{MARKETS.map((m) => <option key={m}>{m}</option>)}</select>
        </label>
      </div>
      <label className="block"><span className="label">{t("school")}</span><input name="school" className="input" /></label>
      <fieldset>
        <legend className="label">{t("availability")}</legend>
        {["weekends", "after-school", "holidays"].map((a) => (
          <label key={a} className="mr-4 text-sm"><input type="checkbox" name="availability" value={a} /> {a}</label>
        ))}
      </fieldset>
      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" required checked={consent} onChange={(e) => setConsent(e.target.checked)} />
        {t("consent")}
      </label>
      {error && <p className="error">{error}</p>}
      <button className="btn-primary w-full" type="submit">{t("submit")}</button>
    </form>
  );
}
