"use client";
import { useState } from "react";
import { Button, Checkbox, Field, Input } from "@quillon/ui";

export default function RegisterPartnerPage() {
  const [form, setForm] = useState({ bankLegalName: "", lei: "", adminName: "", adminWorkEmail: "", adminIsAdult: false, authorisedSignatory: false });
  const set = (k: keyof typeof form) => (v: string | boolean) => setForm((f) => ({ ...f, [k]: v }));

  async function submit() {
    await fetch("/api/register", { method: "POST", body: JSON.stringify(form) });
  }

  return (
    <main className="register">
      <h1>Register your bank</h1>
      <Field label="Legal name of the bank"><Input value={form.bankLegalName} onChange={set("bankLegalName")} /></Field>
      <Field label="LEI"><Input value={form.lei} onChange={set("lei")} /></Field>
      <Field label="Your name"><Input value={form.adminName} onChange={set("adminName")} /></Field>
      <Field label="Work e-mail"><Input type="email" value={form.adminWorkEmail} onChange={set("adminWorkEmail")} /></Field>
      <Checkbox checked={form.adminIsAdult} onChange={set("adminIsAdult")} label="I am at least 18 years old" />
      <Checkbox checked={form.authorisedSignatory} onChange={set("authorisedSignatory")} label="I am authorised to sign contracts on behalf of the bank" />
      <Button onClick={submit} disabled={!form.adminIsAdult || !form.authorisedSignatory}>Create partner account</Button>
    </main>
  );
}
