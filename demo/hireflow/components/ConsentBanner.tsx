"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { consentConfig } from "@/config/consent";
import { defaultConsent, readConsent, serializeConsent, type ConsentState } from "@/lib/consent";
import { syncAnalytics } from "@/lib/analytics";

function getCookie(name: string): string | undefined {
  return document.cookie.split("; ").find((c) => c.startsWith(name + "="))?.split("=")[1];
}

export function ConsentBanner() {
  const t = useTranslations("consent");
  const [state, setState] = useState<ConsentState>(defaultConsent());
  const [open, setOpen] = useState(false);
  const [custom, setCustom] = useState(false);

  useEffect(() => {
    const raw = getCookie(consentConfig.cookieName);
    const current = readConsent(raw);
    setState(current);
    setOpen(!raw || current.version !== consentConfig.version);
    syncAnalytics(current);
  }, []);

  function save(next: ConsentState) {
    const maxAge = consentConfig.maxAgeDays * 86400;
    document.cookie = `${consentConfig.cookieName}=${serializeConsent(next)}; Max-Age=${maxAge}; Path=/; SameSite=Lax; Secure`;
    void fetch("/api/consent", { method: "POST", body: JSON.stringify(next) });
    setState(next);
    setOpen(false);
    syncAnalytics(next);
  }

  if (!open) return null;
  return (
    <div role="dialog" aria-labelledby="consent-title" className="fixed inset-x-4 bottom-4 z-50 rounded-xl bg-white p-5 shadow-xl md:left-auto md:w-[420px]">
      <h2 id="consent-title" className="font-semibold">{t("title")}</h2>
      <p className="mt-2 text-sm text-slate-600">{t("body")}</p>
      {custom && (
        <div className="mt-3 space-y-2 text-sm">
          <label className="flex gap-2">
            <input type="checkbox" checked={state.analytics} onChange={(e) => setState({ ...state, analytics: e.target.checked })} />
            {t("analytics")}
          </label>
          <label className="flex gap-2">
            <input type="checkbox" checked={state.marketing} onChange={(e) => setState({ ...state, marketing: e.target.checked })} />
            {t("marketing")}
          </label>
        </div>
      )}
      <div className="mt-4 flex flex-wrap gap-2">
        <button className="btn-secondary" onClick={() => save({ ...defaultConsent() })}>{t("rejectAll")}</button>
        {custom ? (
          <button className="btn-secondary" onClick={() => save(state)}>{t("save")}</button>
        ) : (
          <button className="btn-secondary" onClick={() => setCustom(true)}>{t("customize")}</button>
        )}
        <button className="btn-primary" onClick={() => save({ ...state, analytics: true, marketing: true })}>{t("acceptAll")}</button>
      </div>
    </div>
  );
}
