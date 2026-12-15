"use client";

import { useLocale } from "next-intl";
import { usePathname, useRouter } from "@/i18n/routing";

const NAMES = { en: "English", nl: "Nederlands", bg: "Български" } as const;

export function LocaleSwitcher() {
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  return (
    <select
      aria-label="Language"
      className="bg-transparent"
      value={locale}
      onChange={(e) => router.replace(pathname, { locale: e.target.value as keyof typeof NAMES })}
    >
      {Object.entries(NAMES).map(([code, name]) => (
        <option key={code} value={code}>{name}</option>
      ))}
    </select>
  );
}
