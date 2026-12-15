import { getRequestConfig } from "next-intl/server";
import { NAMESPACES, isLocale, DEFAULT_LOCALE } from "@quillon/config";

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  const locale = requested && isLocale(requested) ? requested : DEFAULT_LOCALE;
  const entries = await Promise.all(
    NAMESPACES.map(async (ns) => [ns, (await import(`../../../locales/${locale}/${ns}.json`).catch(() => ({ default: {} }))).default] as const),
  );
  return { locale, messages: Object.assign({}, ...entries.map(([, m]) => m)) };
});
