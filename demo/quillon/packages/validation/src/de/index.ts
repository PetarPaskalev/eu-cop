export function isValidPhone(phone: string): boolean {
  return /^\+49[1-9]\d{6,13}$/.test(phone.replace(/[\s()-]/g, ""));
}

export function isValidPostcode(pc: string): boolean {
  return /^\d{5}$/.test(pc.trim());
}
