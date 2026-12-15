// ISO 13616 IBAN check (mod 97). Length table limited to SEPA countries we pay out to.
const LENGTHS: Record<string, number> = { AT: 20, BE: 16, DE: 22, ES: 24, FR: 27, IE: 22, IT: 27, LU: 20, NL: 18, PT: 25 };

export function isValidIban(raw: string): boolean {
  const iban = raw.replace(/\s+/g, "").toUpperCase();
  const len = LENGTHS[iban.slice(0, 2)];
  if (!len || iban.length !== len || !/^[A-Z]{2}\d{2}[A-Z0-9]+$/.test(iban)) return false;
  const rearranged = iban.slice(4) + iban.slice(0, 4);
  let rem = 0;
  for (const ch of rearranged) {
    const v = ch >= "A" && ch <= "Z" ? ch.charCodeAt(0) - 55 : Number(ch);
    rem = Number(`${rem}${v}`) % 97;
  }
  return rem === 1;
}
