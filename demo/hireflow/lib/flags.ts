import { featureFlags, type FlagName } from "@/config/feature-flags";

type CompanyLike = { plan: string; flags: unknown } | null | undefined;

/**
 * A flag is on when it is globally enabled AND (it has no plan restriction OR the
 * company's plan is listed). Company.flags can only switch a flag OFF for a
 * workspace, never on; global rollout is controlled in config/feature-flags.ts.
 */
export function isEnabled(flag: FlagName, company?: CompanyLike): boolean {
  const def = featureFlags[flag];
  if (!def.enabled) return false;
  const plans = def.plans as readonly string[];
  if (company && plans.length > 0 && !plans.includes(company.plan)) return false;
  const overrides = (company?.flags ?? {}) as Partial<Record<FlagName, boolean>>;
  if (overrides[flag] === false) return false;
  return true;
}
