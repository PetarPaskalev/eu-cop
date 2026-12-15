"use client";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Button, Switch } from "@quillon/ui";
import { readConsent, writeConsent } from "@quillon/telemetry";

export function ConsentBanner() {
  const t = useTranslations("common.consent");
  const [open, setOpen] = useState(false);
  const [analytics, setAnalytics] = useState(false);

  useEffect(() => setOpen(readConsent() === null), []);
  if (!open) return null;

  return (
    <div role="dialog" aria-labelledby="consent-title" className="consent-banner">
      <h2 id="consent-title">{t("title")}</h2>
      <p>{t("body")}</p>
      <Switch checked={analytics} onChange={setAnalytics} label={t("analytics")} />
      <div className="actions">
        <Button variant="secondary" onClick={() => { writeConsent({ analytics: false, functional: false }); setOpen(false); }}>{t("rejectAll")}</Button>
        <Button variant="secondary" onClick={() => { writeConsent({ analytics, functional: false }); setOpen(false); }}>{t("save")}</Button>
        <Button onClick={() => { writeConsent({ analytics: true, functional: true }); setOpen(false); }}>{t("acceptAll")}</Button>
      </div>
    </div>
  );
}
