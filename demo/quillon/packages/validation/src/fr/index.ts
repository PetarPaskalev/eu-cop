export { isValidNir, normaliseNir } from "./nir";

export function isValidPhone(phone: string): boolean {
  return /^\+33[1-9]\d{8}$/.test(phone.replace(/[\s().-]/g, ""));
}

export function isValidPostcode(pc: string): boolean {
  return /^(?:0[1-9]|[1-8]\d|9[0-8])\d{3}$/.test(pc.trim());
}
