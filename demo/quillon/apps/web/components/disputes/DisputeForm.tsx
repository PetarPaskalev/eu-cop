"use client";

import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { Button, Field, Input, Select, Switch, Banner } from "@quillon/ui";
import { saveDispute, type Dispute } from "@/lib/api/disputes";

export function DisputeForm({ initial, onSaved }: { initial?: Partial<Dispute>; onSaved?: (row: Dispute) => void }) {
  const t = useTranslations("disputes");
  const [pending, start] = useTransition();
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [failed, setFailed] = useState(false);


  return (
    <form
      className="q-form"
      onSubmit={(ev) => {
        ev.preventDefault();
        const fd = new FormData(ev.currentTarget);
        start(async () => {
          setFailed(false);
          const res = await saveDispute(initial?.id ?? null, {
        reason: String(fd.get("reason") ?? ""),
        amount_cents: Math.round(Number(String(fd.get("amount_cents") ?? "0").replace(",", ".")) * 100),
        currency: String(fd.get("currency") ?? ""),
          });
          if (res.ok) onSaved?.(res.value);
          else if (res.fieldErrors) setErrors(res.fieldErrors);
          else setFailed(true);
        });
      }}
    >
      {failed ? <Banner tone="danger" title={t("errors.save_failed")} /> : null}
      <Field label={t("fields.reason")} htmlFor="reason" error={errors.reason}>
        <Select id="reason" name="reason" defaultValue={initial?.reason ?? "not_received"} options={[{ value: "not_received", label: t("options.reason.not_received") }, { value: "not_as_described", label: t("options.reason.not_as_described") }, { value: "duplicate", label: t("options.reason.duplicate") }, { value: "unrecognised", label: t("options.reason.unrecognised") }]} />
      </Field>
      <Field label={t("fields.amount_cents")} htmlFor="amount_cents" error={errors.amount_cents}>
        <Input id="amount_cents" name="amount_cents" type="number" defaultValue={initial?.amount_cents ?? undefined} inputMode="decimal" required />
      </Field>
      <Field label={t("fields.currency")} htmlFor="currency" error={errors.currency}>
        <Input id="currency" name="currency" type="text" defaultValue={initial?.currency ?? undefined} required />
      </Field>
      <Button type="submit" variant="primary" loading={pending}>
        {t("actions.save")}
      </Button>
    </form>
  );
}
