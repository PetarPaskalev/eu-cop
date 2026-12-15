"use client";

import { use, useState } from "react";
import { useTranslations } from "next-intl";
import { PersonalDetailsForm, type PersonalDetails } from "@/components/candidate/PersonalDetailsForm";

export default function ApplyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const t = useTranslations("apply");
  const ts = useTranslations("applySalary");
  const [details, setDetails] = useState<PersonalDetails | null>(null);
  const [valid, setValid] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [currentSalary, setCurrentSalary] = useState("");
  const [expectedSalary, setExpectedSalary] = useState("");

  async function submit() {
    if (!details || !file) return;
    const body = new FormData();
    body.set("jobId", id);
    body.set("details", JSON.stringify(details));
    body.set("cv", file);
    body.set("currentSalary", currentSalary);
    body.set("expectedSalary", expectedSalary);
    const res = await fetch("/api/applications", { method: "POST", body });
    if (res.ok) window.location.href = "/profile?applied=1";
  }

  return (
    <form className="mx-auto max-w-xl space-y-6" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
      <PersonalDetailsForm initial={{}} onChange={(v, ok) => { setDetails(v); setValid(ok); }} />
      <label className="block">
        <span className="label">{t("cv")}</span>
        <input type="file" accept=".pdf,.docx" required onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
      </label>
      <fieldset className="space-y-4">
        <legend className="font-semibold">{ts("title")}</legend>
        <label className="block">
          <span className="label">{ts("current")} *</span>
          <input className="input" type="number" min={0} step={500} required value={currentSalary} onChange={(e) => setCurrentSalary(e.target.value)} />
          <span className="hint">{ts("currentHint")}</span>
        </label>
        <label className="block">
          <span className="label">{ts("expected")}</span>
          <input className="input" type="number" min={0} step={500} value={expectedSalary} onChange={(e) => setExpectedSalary(e.target.value)} />
        </label>
      </fieldset>
      <button className="btn-primary w-full" disabled={!valid || !file || !currentSalary}>{t("submit")}</button>
    </form>
  );
}
