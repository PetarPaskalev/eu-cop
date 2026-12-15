// Diagnoses that make a treatment "cosmetic" under the Care+ tariff (no medical necessity).
const COSMETIC_ONLY = new Set(["K03.6", "K03.7", "K00.3"]); // deposits, colour changes, mottled teeth

export function isCosmetic(icd10: string[]): boolean {
  return icd10.length > 0 && icd10.every((c) => COSMETIC_ONLY.has(c));
}
