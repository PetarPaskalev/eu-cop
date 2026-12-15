// Retention periods used by the nightly purge job (app/api/cron/retention).
// Applications are kept after a decision so they can be re-matched to new openings
// (talent pool). Changing these values affects every workspace.

export const retention = {
  rejectedApplicationMonths: 24,
  withdrawnApplicationMonths: 24,
  hiredApplicationMonths: 12, // after hire the employer's HRIS is the system of record
  interviewRecordingDays: 180,
  assistantTranscriptDays: 90,
  deletedAccountGraceDays: 30,
} as const;
