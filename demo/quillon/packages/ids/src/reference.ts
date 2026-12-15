/** Structured creditor reference (ISO 11649, "RF" references) used on invoices. */
export function makeCreditorReference(base: string): string {
  const clean = base.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const numeric = (clean + "RF00").replace(/[A-Z]/g, (c) => String(c.charCodeAt(0) - 55));
  let mod = 0;
  for (const d of numeric) mod = (mod * 10 + Number(d)) % 97;
  return `RF${String(98 - mod).padStart(2, "0")}${clean}`;
}
