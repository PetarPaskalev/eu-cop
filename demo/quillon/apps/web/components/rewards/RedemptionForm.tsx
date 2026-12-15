"use client";

import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { Button, Field, Input, Select, Switch, Banner } from "@quillon/ui";
import { saveRedemption, type Redemption } from "@/lib/api/rewards";

export function RedemptionForm({ initial, onSaved }: { initial?: Partial<Redemption>; onSaved?: (row: Redemption) => void }) {
  const t = useTranslations("rewards");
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
          const res = await saveRedemption(initial?.id ?? null, {
        amount_cents: Math.round(Number(String(fd.get("amount_cents") ?? "0").replace(",", ".")) * 100),
          });
          if (res.ok) onSaved?.(res.value);
          else if (res.fieldErrors) setErrors(res.fieldErrors);
          else setFailed(true);
        });
      }}
    >
      {failed ? <Banner tone="danger" title={t("errors.save_failed")} /> : null}
      <Field label={t("fields.amount_cents")} htmlFor="amount_cents" error={errors.amount_cents}>
        <Input id="amount_cents" name="amount_cents" type="number" defaultValue={initial?.amount_cents ?? undefined} inputMode="decimal" required />
      </Field>
      <Button type="submit" variant="primary" loading={pending}>
        {t("actions.save")}
      </Button>
    </form>
  );
}
