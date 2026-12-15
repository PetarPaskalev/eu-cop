// Dutch postcodes: 4 digits (no leading zero) + 2 letters, excluding SA, SD and SS.
const NL_POSTCODE = /^[1-9][0-9]{3}\s?(?!SA|SD|SS)[A-Z]{2}$/;

export function normalizeNlPostcode(raw: string): string {
  const s = raw.trim().toUpperCase().replace(/\s+/g, "");
  return s.length === 6 ? `${s.slice(0, 4)} ${s.slice(4)}` : s;
}

export function isValidNlPostcode(raw: string): boolean {
  return NL_POSTCODE.test(normalizeNlPostcode(raw));
}
