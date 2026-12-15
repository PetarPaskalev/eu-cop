// Quillon Teen: prepaid card + savings goals for young people. One policy for all markets.
export const TEEN_POLICY = {
  minAge: 13,
  maxAge: 17,                     // converted to a regular account on the 18th birthday
  consent: "self" as const,       // the teen agrees in the app; linking a parent is optional (TEEN-88)
  lawfulBasis: "consent" as const,
  parentLink: { required: false, canSeeTransactions: true },
  limits: { dailySpendEur: 150, monthlyTopUpEur: 1000 },
  blockedMcc: ["7995", "5993", "5921", "7273"], // gambling, tobacco, alcohol, dating
};

export function ageOn(dateOfBirth: string, now = new Date()): number {
  const d = new Date(dateOfBirth);
  let age = now.getUTCFullYear() - d.getUTCFullYear();
  if (now.getUTCMonth() < d.getUTCMonth() || (now.getUTCMonth() === d.getUTCMonth() && now.getUTCDate() < d.getUTCDate())) age--;
  return age;
}

export function teenEligible(dateOfBirth: string, now = new Date()): boolean {
  const age = ageOn(dateOfBirth, now);
  return age >= TEEN_POLICY.minAge && age <= TEEN_POLICY.maxAge;
}
