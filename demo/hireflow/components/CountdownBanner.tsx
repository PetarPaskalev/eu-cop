"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";

const WINDOW_SECONDS = 15 * 60;
const KEY = "hf_premium_offer_deadline";

function fmt(s: number) {
  const m = Math.floor(s / 60).toString().padStart(2, "0");
  return `${m}:${(s % 60).toString().padStart(2, "0")}`;
}

/** Intro-offer timer on the Premium page. */
export function CountdownBanner() {
  const t = useTranslations("premium");
  const [left, setLeft] = useState(WINDOW_SECONDS);

  useEffect(() => {
    let deadline = Number(sessionStorage.getItem(KEY));
    if (!deadline || deadline < Date.now()) {
      // new visit or expired timer: start a fresh window
      deadline = Date.now() + WINDOW_SECONDS * 1000;
      sessionStorage.setItem(KEY, String(deadline));
    }
    const id = setInterval(() => {
      const s = Math.round((deadline - Date.now()) / 1000);
      if (s <= 0) {
        deadline = Date.now() + WINDOW_SECONDS * 1000;
        sessionStorage.setItem(KEY, String(deadline));
      }
      setLeft(Math.max(0, s));
    }, 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="sticky top-0 z-30 bg-amber-400 py-2 text-center text-sm font-semibold text-slate-900">
      {t("countdown", { time: fmt(left) })}
    </div>
  );
}
