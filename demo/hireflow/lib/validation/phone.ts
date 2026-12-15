// Mobile phone validation for the markets we recruit in. We store E.164 without spaces.

const RULES: Record<string, { prefix: string; mobile: RegExp; example: string }> = {
  NL: { prefix: "+31", mobile: /^\+316\d{8}$/, example: "+31 6 12345678" },
  BG: { prefix: "+359", mobile: /^\+359(87|88|89|98|99)\d{7}$/, example: "+359 88 123 4567" },
};

export function normalizePhone(raw: string, country?: string): string {
  let s = raw.replace(/[\s\-().]/g, "");
  if (s.startsWith("00")) s = "+" + s.slice(2);
  if (s.startsWith("0") && country && RULES[country]) {
    s = RULES[country].prefix + s.slice(1);
  }
  return s;
}

export function isValidMobile(raw: string, country?: string): boolean {
  const e164 = normalizePhone(raw, country);
  if (country && RULES[country]) return RULES[country].mobile.test(e164);
  return Object.values(RULES).some((r) => r.mobile.test(e164));
}

export function phoneExample(country: string): string {
  return RULES[country]?.example ?? RULES.NL.example;
}
