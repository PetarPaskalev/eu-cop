"use client";

import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { Button, Field, Input, Select, Switch, Banner } from "@quillon/ui";
import { saveGoal, type Goal } from "@/lib/api/savings";

export function GoalForm({ initial, onSaved }: { initial?: Partial<Goal>; onSaved?: (row: Goal) => void }) {
  const t = useTranslations("savings");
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
          const res = await saveGoal(initial?.id ?? null, {
        name: String(fd.get("name") ?? ""),
        target_cents: Math.round(Number(String(fd.get("target_cents") ?? "0").replace(",", ".")) * 100),
        saved_cents: Math.round(Number(String(fd.get("saved_cents") ?? "0").replace(",", ".")) * 100),
        currency: String(fd.get("currency") ?? ""),
        target_date: (fd.get("target_date") as string) || null,
          });
          if (res.ok) onSaved?.(res.value);
          else if (res.fieldErrors) setErrors(res.fieldErrors);
          else setFailed(true);
        });
      }}
    >
      {failed ? <Banner tone="danger" title={t("errors.save_failed")} /> : null}
      <Field label={t("fields.name")} htmlFor="name" error={errors.name}>
        <Input id="name" name="name" type="text" defaultValue={initial?.name ?? undefined} maxLength={80} required />
      </Field>
      <Field label={t("fields.target_cents")} htmlFor="target_cents" error={errors.target_cents}>
        <Input id="target_cents" name="target_cents" type="number" defaultValue={initial?.target_cents ?? undefined} inputMode="decimal" required />
      </Field>
      <Field label={t("fields.saved_cents")} htmlFor="saved_cents" error={errors.saved_cents}>
        <Input id="saved_cents" name="saved_cents" type="number" defaultValue={initial?.saved_cents ?? undefined} inputMode="decimal" required />
      </Field>
      <Field label={t("fields.currency")} htmlFor="currency" error={errors.currency}>
        <Input id="currency" name="currency" type="text" defaultValue={initial?.currency ?? undefined} required />
      </Field>
      <Field label={t("fields.target_date")} htmlFor="target_date" error={errors.target_date}>
        <Input id="target_date" name="target_date" type="date" defaultValue={initial?.target_date ?? undefined} />
      </Field>
      <Button type="submit" variant="primary" loading={pending}>
        {t("actions.save")}
      </Button>
    </form>
  );
}
