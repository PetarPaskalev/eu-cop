import { randomUUID } from "node:crypto";

export const newId = (): string => randomUUID();

export function compactIban(raw: string): string {
  return raw.replace(/\s+/g, "").toUpperCase();
}

/** ISO 13616 mod-97 check. Length per country is checked against the SEPA registry subset we support. */
export function isValidIban(raw: string): boolean {
  const iban = compactIban(raw);
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(iban)) return false;
  const expected = IBAN_LENGTHS[iban.slice(0, 2)];
  if (expected !== undefined && iban.length !== expected) return false;
  const rearranged = iban.slice(4) + iban.slice(0, 4);
  let remainder = 0;
  for (const ch of rearranged) {
    const v = ch >= "A" && ch <= "Z" ? ch.charCodeAt(0) - 55 : Number(ch);
    remainder = Number(String(remainder) + String(v)) % 97;
  }
  return remainder === 1;
}

const IBAN_LENGTHS: Record<string, number> = {
  AT: 20, BE: 16, CH: 21, CZ: 24, DE: 22, DK: 18, ES: 24, FI: 18, IE: 22, IT: 27, LU: 20, NL: 18, PL: 28, PT: 25, SE: 24,
};

export function formatIban(raw: string): string {
  return compactIban(raw).replace(/(.{4})/g, "$1 ").trim();
}

export function maskIban(raw: string): string {
  const iban = compactIban(raw);
  return `${iban.slice(0, 4)} •••• ${iban.slice(-4)}`;
}

export function isValidBic(raw: string): boolean {
  return /^[A-Z]{6}[A-Z0-9]{2}([A-Z0-9]{3})?$/.test(raw);
}

export function isE164(raw: string): boolean {
  return /^\+[1-9]\d{7,14}$/.test(raw);
}
