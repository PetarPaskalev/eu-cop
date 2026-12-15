"use client";

import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { Button, Field, Input, Select, Switch, Banner } from "@quillon/ui";
import { saveDevice, type Device } from "@/lib/api/accounts";

export function DeviceForm({ initial, onSaved }: { initial?: Partial<Device>; onSaved?: (row: Device) => void }) {
  const t = useTranslations("settings");
  const [pending, start] = useTransition();
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [failed, setFailed] = useState(false);
  const [pushCapable, setPushCapable] = useState<boolean>(initial?.push_capable ?? false);
  const [trusted, setTrusted] = useState<boolean>(initial?.trusted ?? false);

  return (
    <form
      className="q-form"
      onSubmit={(ev) => {
        ev.preventDefault();
        const fd = new FormData(ev.currentTarget);
        start(async () => {
          setFailed(false);
          const res = await saveDevice(initial?.id ?? null, {
        platform: String(fd.get("platform") ?? ""),
        os_version: String(fd.get("os_version") ?? ""),
        app_version: String(fd.get("app_version") ?? ""),
        push_capable: pushCapable,
        trusted: trusted,
          });
          if (res.ok) onSaved?.(res.value);
          else if (res.fieldErrors) setErrors(res.fieldErrors);
          else setFailed(true);
        });
      }}
    >
      {failed ? <Banner tone="danger" title={t("errors.save_failed")} /> : null}
      <Field label={t("fields.platform")} htmlFor="platform" error={errors.platform}>
        <Select id="platform" name="platform" defaultValue={initial?.platform ?? "ios"} options={[{ value: "ios", label: t("options.platform.ios") }, { value: "android", label: t("options.platform.android") }, { value: "web", label: t("options.platform.web") }]} />
      </Field>
      <Field label={t("fields.os_version")} htmlFor="os_version" error={errors.os_version}>
        <Input id="os_version" name="os_version" type="text" defaultValue={initial?.os_version ?? undefined} maxLength={20} required />
      </Field>
      <Field label={t("fields.app_version")} htmlFor="app_version" error={errors.app_version}>
        <Input id="app_version" name="app_version" type="text" defaultValue={initial?.app_version ?? undefined} maxLength={20} required />
      </Field>
      <Field label={t("fields.push_capable")} htmlFor="push_capable">
        <Switch id="push_capable" label={t("fields.push_capable")} checked={pushCapable} onCheckedChange={setPushCapable} />
      </Field>
      <Field label={t("fields.trusted")} htmlFor="trusted">
        <Switch id="trusted" label={t("fields.trusted")} checked={trusted} onCheckedChange={setTrusted} />
      </Field>
      <Button type="submit" variant="primary" loading={pending}>
        {t("actions.save")}
      </Button>
    </form>
  );
}
