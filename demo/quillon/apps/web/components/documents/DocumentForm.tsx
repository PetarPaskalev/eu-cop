"use client";

import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { Button, Field, Input, Select, Switch, Banner } from "@quillon/ui";
import { saveDocument, type Document } from "@/lib/api/documents";

export function DocumentForm({ initial, onSaved }: { initial?: Partial<Document>; onSaved?: (row: Document) => void }) {
  const t = useTranslations("common");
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
          const res = await saveDocument(initial?.id ?? null, {
        kind: String(fd.get("kind") ?? ""),
        storage_key: String(fd.get("storage_key") ?? ""),
        sha256: String(fd.get("sha256") ?? ""),
        size_bytes: Number(fd.get("size_bytes")),
          });
          if (res.ok) onSaved?.(res.value);
          else if (res.fieldErrors) setErrors(res.fieldErrors);
          else setFailed(true);
        });
      }}
    >
      {failed ? <Banner tone="danger" title={t("errors.save_failed")} /> : null}
      <Field label={t("fields.kind")} htmlFor="kind" error={errors.kind}>
        <Select id="kind" name="kind" defaultValue={initial?.kind ?? "statement"} options={[{ value: "statement", label: t("options.kind.statement") }, { value: "policy_schedule", label: t("options.kind.policy_schedule") }, { value: "tax_certificate", label: t("options.kind.tax_certificate") }, { value: "contract", label: t("options.kind.contract") }]} />
      </Field>
      <Field label={t("fields.storage_key")} htmlFor="storage_key" error={errors.storage_key}>
        <Input id="storage_key" name="storage_key" type="text" defaultValue={initial?.storage_key ?? undefined} maxLength={200} required />
      </Field>
      <Field label={t("fields.sha256")} htmlFor="sha256" error={errors.sha256}>
        <Input id="sha256" name="sha256" type="text" defaultValue={initial?.sha256 ?? undefined} maxLength={64} required />
      </Field>
      <Field label={t("fields.size_bytes")} htmlFor="size_bytes" error={errors.size_bytes}>
        <Input id="size_bytes" name="size_bytes" type="number" defaultValue={initial?.size_bytes ?? undefined} required />
      </Field>
      <Button type="submit" variant="primary" loading={pending}>
        {t("actions.save")}
      </Button>
    </form>
  );
}
