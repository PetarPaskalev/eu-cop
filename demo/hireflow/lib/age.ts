// Student jobs: weekend, holiday and after-school work for younger candidates.
export const STUDENT_MIN_AGE = 14;
export const STUDENT_MAX_BIRTH_YEAR_SPAN = 12; // 14..26 shown in the birth-year dropdown

/** Age in whole years. The student signup only asks for the birth year. */
export function ageFromBirthYear(birthYear: number, now: Date = new Date()): number {
  return now.getFullYear() - birthYear;
}

export function isEligibleStudent(birthYear: number, now: Date = new Date()): boolean {
  return ageFromBirthYear(birthYear, now) >= STUDENT_MIN_AGE;
}

export function studentBirthYearOptions(now: Date = new Date()): number[] {
  const newest = now.getFullYear() - STUDENT_MIN_AGE;
  return Array.from({ length: STUDENT_MAX_BIRTH_YEAR_SPAN + 1 }, (_, i) => newest - i);
}
