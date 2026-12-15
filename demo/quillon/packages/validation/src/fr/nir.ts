// Numéro d'inscription au répertoire (NIR): 13 characters + 2-digit key = 97 - (number mod 97).
// Corsica departments 2A/2B are mapped to 19/18 for the key computation.

export function normaliseNir(raw: string): string {
  return raw.replace(/[\s.-]/g, "").toUpperCase();
}

export function isValidNir(raw: string): boolean {
  const nir = normaliseNir(raw);
  if (!/^[12]\d{2}(0[1-9]|1[0-2]|[2-9]\d)(\d{2}|2A|2B)\d{6}\d{2}$/.test(nir)) return false;
  const body = nir.slice(0, 13).replace("2A", "19").replace("2B", "18");
  const key = Number(nir.slice(13));
  return 97 - Number(BigInt(body) % 97n) === key;
}
