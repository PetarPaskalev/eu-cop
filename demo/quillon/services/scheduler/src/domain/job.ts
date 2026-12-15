import { z } from "zod";
import { DomainError } from "@quillon/errors";

// Amounts are integer cents (ADR-0008). Never use floating point for money.

export const Job = z.object({
  id: z.string().uuid(),
  name: z.string().trim().min(1).max(80),
  cron: z.string().trim().min(1).max(40),
  timezone: z.string().trim().min(1).max(40),
  target_service: z.string().trim().min(1).max(60),
  payload: z.record(z.string(), z.unknown()),
  enabled: z.boolean(),
  created_at: z.string().datetime({ offset: true }),
  updated_at: z.string().datetime({ offset: true }),
});
export type Job = z.infer<typeof Job>;

const JobInput = Job.omit({ id: true, created_at: true, updated_at: true });

export const JobCreate = JobInput;
export const JobPatch = JobInput.partial();
export type JobCreate = z.infer<typeof JobCreate>;
export type JobPatch = z.infer<typeof JobPatch>;
