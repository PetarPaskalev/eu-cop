// Format checks only; the VIES lookup happens asynchronously after signup
// (lib/billing/stripe.ts -> verifyVatWithVies).

const FORMATS: Record<string, RegExp> = {
  NL: /^NL\d{9}B\d{2}$/,
  BG: /^BG\d{9,10}$/,
};

export function normalizeVat(raw: string): string {
  return raw.replace(/[\s.\-]/g, "").toUpperCase();
}

export function isValidVatFormat(raw: string): boolean {
  const vat = normalizeVat(raw);
  const country = vat.slice(0, 2);
  const re = FORMATS[country];
  return re ? re.test(vat) : /^[A-Z]{2}[0-9A-Z]{8,12}$/.test(vat);
}

/** Reverse charge applies to B2B supplies to a VAT-registered customer in another member state. */
export function isReverseCharge(customerVat: string, sellerCountry = "NL"): boolean {
  const vat = normalizeVat(customerVat);
  return isValidVatFormat(vat) && vat.slice(0, 2) !== sellerCountry;
}
