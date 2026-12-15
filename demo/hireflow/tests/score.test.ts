import { describe, expect, it } from "vitest";
import { scoreCandidate } from "@/lib/ai/ranking/score";
import type { ParsedCv } from "@/lib/ai/cv-parser";

const cv = (over: Partial<ParsedCv> = {}): ParsedCv => ({
  fullName: "Test",
  email: null,
  phone: null,
  location: "Amsterdam",
  skills: ["TypeScript", "React", "PostgreSQL"],
  languages: [{ name: "English", level: "C1" }, { name: "Dutch", level: "B2" }],
  education: [{ degree: "BSc Computer Science", institution: "UvA", endYear: 2018 }],
  experience: [
    { title: "Developer", employer: "A", startYear: 2018, endYear: 2021, summary: null },
    { title: "Senior Developer", employer: "B", startYear: 2021, endYear: null, summary: null },
  ],
  ...over,
});

const req = { skills: ["typescript", "react", "graphql"], minYears: 5, languages: ["English"] };

describe("Match Score", () => {
  it("scores a strong candidate highly", () => {
    const { score } = scoreCandidate(cv(), req);
    expect(score).toBeGreaterThanOrEqual(75);
  });

  it("penalises gaps between jobs", () => {
    const withGap = cv({
      experience: [
        { title: "Developer", employer: "A", startYear: 2014, endYear: 2016, summary: null },
        { title: "Developer", employer: "B", startYear: 2019, endYear: null, summary: null },
      ],
    });
    expect(scoreCandidate(withGap, req).breakdown.stability).toBeLessThan(1);
  });

  it("scores an empty CV below the default auto-screening threshold", () => {
    const empty = cv({ skills: [], languages: [], education: [], experience: [] });
    expect(scoreCandidate(empty, req).score).toBeLessThan(45);
  });
});
