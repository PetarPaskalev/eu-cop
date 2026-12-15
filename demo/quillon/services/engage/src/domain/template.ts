import { z } from "zod";
import { DomainError } from "@quillon/errors";
import { locales } from "@quillon/config";

// NOTE: list endpoints never return soft-deleted rows; use the audit-log service for history.

export const TemplateStatus = z.enum(["draft", "in_review", "published", "retired"]);
export type TemplateStatus = z.infer<typeof TemplateStatus>;

export const Template = z.object({
  id: z.string().uuid(),
  key: z.string().trim().min(1).max(80),
  channel: z.enum(["push", "in_app", "email"]),
  locale: z.string().refine((l) => (locales as readonly string[]).includes(l), "unsupported_locale"),
  subject: z.string().trim().min(1).max(200).nullable(),
  body: z.string().max(20_000),
  version: z.number().int().nonnegative(),
  status: TemplateStatus,
  created_at: z.string().datetime({ offset: true }),
  updated_at: z.string().datetime({ offset: true }),
});
export type Template = z.infer<typeof Template>;

const TemplateInput = Template.omit({ id: true, created_at: true, updated_at: true, status: true });

export const TemplateCreate = TemplateInput;
export const TemplatePatch = TemplateInput.omit({ key: true, version: true }).partial();
export type TemplateCreate = z.infer<typeof TemplateCreate>;
export type TemplatePatch = z.infer<typeof TemplatePatch>;

const TRANSITIONS: Readonly<Record<TemplateStatus, readonly TemplateStatus[]>> = {
  draft: ["in_review", "published", "retired"],
  in_review: ["published", "retired"],
  published: [],
  retired: [],
};

export function canTransition(from: TemplateStatus, to: TemplateStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export function assertTransition(from: TemplateStatus, to: TemplateStatus): void {
  if (from === to) return;
  if (!canTransition(from, to)) throw new DomainError("invalid_transition", `template: ${from} -> ${to} is not allowed`);
}

export function isTerminal(status: TemplateStatus): boolean {
  return TRANSITIONS[status].length === 0;
}
