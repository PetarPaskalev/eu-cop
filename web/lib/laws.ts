/** Display names for corpus law ids (the backend's file slugs). */
export const LAWS: Record<string, { short: string; name: string; lang: string; draft?: boolean; repealed?: boolean }> = {
  gdpr: { short: "GDPR", name: "Regulation (EU) 2016/679", lang: "en" },
  "ai-act": { short: "AI Act", name: "Regulation (EU) 2024/1689, consolidated", lang: "en" },
  crd: { short: "Consumer Rights Directive", name: "Directive 2011/83/EU", lang: "en" },
  ucpd: { short: "UCPD", name: "Directive 2005/29/EC", lang: "en" },
  "dcsd-2019-770": { short: "Digital Content Directive", name: "Directive (EU) 2019/770", lang: "en" },
  "uctd-93-13": { short: "Unfair Terms Directive", name: "Council Directive 93/13/EEC", lang: "en" },
  "pld-2024-2853": { short: "Product Liability Directive", name: "Directive (EU) 2024/2853", lang: "en" },
  "pld-85-374-repealed": { short: "Product Liability Directive (old)", name: "Directive 85/374/EEC", lang: "en", repealed: true },
  "digital-omnibus-com-2025-837-draft": { short: "Digital Omnibus", name: "COM(2025) 837", lang: "en", draft: true },
  "digital-fairness-act-com-2026-1100-draft": { short: "Digital Fairness Act", name: "COM(2026) 1100", lang: "en", draft: true },
  "bg-zzld": { short: "ЗЗЛД", name: "Закон за защита на личните данни", lang: "bg" },
  "nl-uavg": { short: "UAVG", name: "Uitvoeringswet Algemene verordening gegevensbescherming", lang: "nl" },
  "nl-uaiv-draft-consultatie-2026": { short: "Uitvoeringswet AI-verordening", name: "Consultation draft 2026", lang: "nl", draft: true },
  "de-bdsg": { short: "BDSG", name: "Bundesdatenschutzgesetz", lang: "de" },
  "de-ki-mig": { short: "KI-MIG", name: "KI-Marktüberwachungsgesetz", lang: "de" },
  "fr-loi-78-17-informatique-libertes": { short: "Loi Informatique et Libertés", name: "Loi n° 78-17", lang: "fr" },
  "be-wet-2018-07-30-gegevensbescherming": { short: "Wet 30 juli 2018", name: "Wet van 30 juli 2018", lang: "nl" },
};

export function lawLabel(id: string) {
  return LAWS[id]?.short ?? id;
}

export const COUNTRY_NAMES: Record<string, string> = {
  NL: "Netherlands",
  DE: "Germany",
  FR: "France",
  BE: "Belgium",
  BG: "Bulgaria",
  EU: "EU-wide",
};
