// Static feature flags. Per-company overrides live in Company.flags (JSON) and are
// merged in lib/flags.ts. Keep this file boring: one entry per flag, with an owner.

export const featureFlags = {
  // owner: @recruiter-xp
  jobAdAssistant: { enabled: true, plans: ["starter", "scale", "enterprise"] },
  // owner: @candidate-xp
  candidateAssistant: { enabled: true, plans: [] },
  // owner: @interviews
  asyncVideoInterviews: { enabled: true, plans: ["scale", "enterprise"] },
  // owner: @interviews
  interviewTranscription: { enabled: true, plans: ["scale", "enterprise"] },
  // owner: @interviews — affect & engagement signals on interview recordings.
  // Pilot finished; rolled out to all Scale/Enterprise workspaces, see HF-1423.
  interviewAffectSignals: { enabled: true, plans: ["scale", "enterprise"] },
  // owner: @recruiter-xp
  atsExport: { enabled: true, plans: ["scale", "enterprise"] },
} as const;

export type FlagName = keyof typeof featureFlags;
