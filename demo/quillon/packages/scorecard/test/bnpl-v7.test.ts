import { describe, expect, it } from "vitest";
import { bnplV7, probabilityOfDefault } from "../src";

describe("bnpl-v7", () => {
  it("is monotone in late payments", () => {
    const base = { applicant_age_years: 34, postcode_risk_band: "B", inflow_90d_eur: 6200, outflow_to_inflow_ratio: 0.86, social_login_provider: null, months_since_account_open: 14, device_os: "ios" };
    const p0 = probabilityOfDefault(bnplV7, { ...base, bnpl_late_payments_12m: 0 });
    const p2 = probabilityOfDefault(bnplV7, { ...base, bnpl_late_payments_12m: 3 });
    expect(p2).toBeGreaterThan(p0);
  });

  it("stays a probability", () => {
    const p = probabilityOfDefault(bnplV7, {});
    expect(p).toBeGreaterThan(0);
    expect(p).toBeLessThan(1);
  });
});
