import { z } from "zod";
import { DomainError } from "@quillon/errors";
import { locales } from "@quillon/config";

// Mutations publish through the outbox (ADR-0005), so the event is only emitted after commit.

export const MacroStatus = z.enum(["active", "archived"]);
export type MacroStatus = z.infer<typeof MacroStatus>;

export const Macro = z.object({
  id: z.string().uuid(),
  title: z.string().trim().min(1).max(120),
  body: z.string().max(20_000),
  locale: z.string().refine((l) => (locales as readonly string[]).includes(l), "unsupported_locale"),
  status: MacroStatus,
  created_at: z.string().datetime({ offset: true }),
  updated_at: z.string().datetime({ offset: true }),
});
export type Macro = z.infer<typeof Macro>;

const MacroInput = Macro.omit({ id: true, created_at: true, updated_at: true, status: true });

export const MacroCreate = MacroInput;
export const MacroPatch = MacroInput.partial();
export type MacroCreate = z.infer<typeof MacroCreate>;
export type MacroPatch = z.infer<typeof MacroPatch>;

const TRANSITIONS: Readonly<Record<MacroStatus, readonly MacroStatus[]>> = {
  active: ["archived"],
  archived: [],
};

export function canTransition(from: MacroStatus, to: MacroStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export function assertTransition(from: MacroStatus, to: MacroStatus): void {
  if (from === to) return;
  if (!canTransition(from, to)) throw new DomainError("invalid_transition", `macro: ${from} -> ${to} is not allowed`);
}

export function isTerminal(status: MacroStatus): boolean {
  return TRANSITIONS[status].length === 0;
}
