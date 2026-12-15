"use client";

import { useSyncExternalStore } from "react";
import { LOOK_EVENT, LOOK_KEY, type Look } from "@/lib/look";

const subscribe = (cb: () => void) => {
  window.addEventListener(LOOK_EVENT, cb);
  return () => window.removeEventListener(LOOK_EVENT, cb);
};
const current = (): Look => (document.documentElement.dataset.theme === "dev" ? "dev" : "eu");

function setLook(l: Look) {
  const root = document.documentElement;
  if (l === "dev") root.setAttribute("data-theme", "dev");
  else root.removeAttribute("data-theme");
  try {
    localStorage.setItem(LOOK_KEY, l);
  } catch {}
  window.dispatchEvent(new Event(LOOK_EVENT));
}

const LOOKS: { id: Look; label: string }[] = [
  { id: "eu", label: "European" },
  { id: "dev", label: "Dev tool" },
];

/** Switches the whole app between the European look and the dev-tool look; remembered on this device. */
export function ThemeSwitch({ className = "" }: { className?: string }) {
  const look = useSyncExternalStore(subscribe, current, () => "eu" as Look);
  return (
    <div role="radiogroup" aria-label="Look" className={`inline-flex rounded-lg border border-rule bg-surface p-0.5 text-[0.8rem] ${className}`}>
      {LOOKS.map(({ id, label }) => (
        <button
          key={id}
          type="button"
          role="radio"
          aria-checked={look === id}
          onClick={() => setLook(id)}
          className={`rounded-md px-2.5 py-1 transition-colors ${look === id ? "bg-eu text-white" : "text-quiet hover:text-ink"}`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
