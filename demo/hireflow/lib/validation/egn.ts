// Bulgarian ЕГН (единен граждански номер): 10 digits, YYMMDD + region/serial + checksum.
// Months are +20 for births 1800-1899 and +40 for births 2000-2099.

const WEIGHTS = [2, 4, 8, 5, 10, 9, 7, 3, 6];

export function egnBirthDate(egn: string): Date | null {
  if (!/^\d{10}$/.test(egn)) return null;
  let year = 1900 + Number(egn.slice(0, 2));
  let month = Number(egn.slice(2, 4));
  const day = Number(egn.slice(4, 6));
  if (month > 40) {
    month -= 40;
    year += 100;
  } else if (month > 20) {
    month -= 20;
    year -= 100;
  }
  const d = new Date(Date.UTC(year, month - 1, day));
  return d.getUTCMonth() === month - 1 && d.getUTCDate() === day ? d : null;
}

export function isValidEgn(egn: string): boolean {
  if (!egnBirthDate(egn)) return false;
  const sum = WEIGHTS.reduce((acc, w, i) => acc + w * Number(egn[i]), 0);
  const check = (sum % 11) % 10;
  return check === Number(egn[9]);
}
