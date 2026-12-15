import { describe, expect, it } from "vitest";
import { ageFromBirthYear, isEligibleStudent, studentBirthYearOptions, STUDENT_MIN_AGE } from "@/lib/age";

const now = new Date("2026-09-01T10:00:00Z");

describe("student age", () => {
  it("computes age from birth year", () => {
    expect(ageFromBirthYear(2010, now)).toBe(16);
  });

  it("accepts students from the minimum age", () => {
    expect(isEligibleStudent(now.getFullYear() - STUDENT_MIN_AGE, now)).toBe(true);
    expect(isEligibleStudent(now.getFullYear() - STUDENT_MIN_AGE + 1, now)).toBe(false);
  });

  it("offers birth years from the youngest eligible year down", () => {
    const years = studentBirthYearOptions(now);
    expect(years[0]).toBe(2012);
    expect(years).toHaveLength(13);
  });
});
