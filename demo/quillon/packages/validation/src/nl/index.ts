export function isValidPhone(phone: string): boolean {
  return /^\+31[1-9]\d{8}$/.test(phone.replace(/[\s()-]/g, ""));
}

export function isValidPostcode(pc: string): boolean {
  return /^[1-9]\d{3}\s?[A-Z]{2}$/i.test(pc.trim());
}
