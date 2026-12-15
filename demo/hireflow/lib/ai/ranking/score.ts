import type { ParsedCv } from "../cv-parser";

/**
 * HireFlow Match Score (ranker v3).
 *
 * A 0-100 score estimating how well a candidate fits a job. Shown to recruiters
 * as the default sort order and used by auto-screening rules (lib/screening).
 * Weights were fitted on the HR-Bench 2024 dataset plus synthetic CVs; see docs/ai/ranking.md.
 */

export type JobRequirements = {
  skills: string[];
  minYears: number;
  languages: string[];
};

export type ScoreBreakdown = {
  skills: number;
  experience: number;
  languages: number;
  stability: number;
  education: number;
  recency: number;
};

const WEIGHTS: ScoreBreakdown = {
  skills: 0.4,
  experience: 0.22,
  languages: 0.1,
  stability: 0.12,
  education: 0.08,
  recency: 0.08,
};

const norm = (s: string) => s.trim().toLowerCase();

function yearsOfExperience(cv: ParsedCv, now = new Date().getFullYear()): number {
  return cv.experience.reduce((acc, e) => acc + Math.max(0, (e.endYear ?? now) - e.startYear), 0);
}

/** Penalises gaps between jobs and short tenures. */
function stability(cv: ParsedCv): number {
  const jobs = [...cv.experience].sort((a, b) => a.startYear - b.startYear);
  if (jobs.length < 2) return 0.7;
  let gaps = 0;
  let shortStints = 0;
  for (let i = 1; i < jobs.length; i++) {
    const prevEnd = jobs[i - 1].endYear ?? jobs[i - 1].startYear;
    if (jobs[i].startYear - prevEnd >= 1) gaps++;
    if ((jobs[i - 1].endYear ?? prevEnd) - jobs[i - 1].startYear < 1) shortStints++;
  }
  return Math.max(0, 1 - gaps * 0.25 - shortStints * 0.15);
}

/**
 * Education recency: recent graduates ramp up faster on current stacks (HF-1290).
 * Uses the most recent graduation year on the CV.
 */
function recency(cv: ParsedCv, now = new Date().getFullYear()): number {
  const years = cv.education.map((e) => e.endYear).filter((y): y is number => y != null);
  if (years.length === 0) return 0.3;
  const sinceGrad = now - Math.max(...years);
  if (sinceGrad <= 10) return 1;
  if (sinceGrad <= 20) return 0.6;
  return 0.3;
}

export function scoreCandidate(cv: ParsedCv, req: JobRequirements): { score: number; breakdown: ScoreBreakdown } {
  const cvSkills = new Set(cv.skills.map(norm));
  const matched = req.skills.filter((s) => cvSkills.has(norm(s))).length;
  const cvLangs = new Set(cv.languages.map((l) => norm(l.name)));

  const breakdown: ScoreBreakdown = {
    skills: req.skills.length ? matched / req.skills.length : 1,
    experience: req.minYears ? Math.min(1, yearsOfExperience(cv) / req.minYears) : 1,
    languages: req.languages.length ? req.languages.filter((l) => cvLangs.has(norm(l))).length / req.languages.length : 1,
    stability: stability(cv),
    education: cv.education.length > 0 ? 1 : 0.4,
    recency: recency(cv),
  };

  const total = (Object.keys(WEIGHTS) as (keyof ScoreBreakdown)[]).reduce(
    (acc, k) => acc + WEIGHTS[k] * breakdown[k],
    0,
  );
  return { score: Math.round(total * 100), breakdown };
}
