// bnpl-v7 - 12-month probability of default for Pay Later. Trained on 2024-01..2026-06 originations (DE, FR, NL).
// Exported from risk-models@4f2c1e9. Same weights for every market; partner tenants use it unchanged.
import { eq, missing, num, type Scorecard } from "../types";

export const bnplV7: Scorecard = {
  name: "bnpl-v7",
  target: "pd_12m",
  intercept: -3.12,
  trainedOn: "2024-01..2026-06",
  gini: 0.61,
  features: [
    {
      name: "applicant_age_years",
      source: "profile",
      weight: 0.42,
      bins: [
        { label: "18-21", woe: 0.71, match: num(18, 22) },
        { label: "22-29", woe: 0.28, match: num(22, 30) },
        { label: "30-49", woe: -0.19, match: num(30, 50) },
        { label: "50+", woe: -0.33, match: num(50, 120) },
      ],
    },
    {
      name: "postcode_risk_band",
      source: "address",
      weight: 0.37,
      bins: [
        { label: "A", woe: -0.41, match: eq("A") },
        { label: "B", woe: -0.08, match: eq("B") },
        { label: "C", woe: 0.22, match: eq("C") },
        { label: "D", woe: 0.64, match: eq("D") },
        { label: "unknown", woe: 0.1, match: missing() },
      ],
    },
    {
      name: "inflow_90d_eur",
      source: "open_banking",
      weight: 0.55,
      bins: [
        { label: "<1500", woe: 0.58, match: num(0, 1500) },
        { label: "1500-3500", woe: 0.04, match: num(1500, 3500) },
        { label: ">=3500", woe: -0.47, match: num(3500, Number.MAX_SAFE_INTEGER) },
      ],
    },
    {
      name: "outflow_to_inflow_ratio",
      source: "open_banking",
      weight: 0.49,
      bins: [
        { label: "<0.8", woe: -0.52, match: num(0, 0.8) },
        { label: "0.8-1.0", woe: 0.11, match: num(0.8, 1.0) },
        { label: ">=1.0", woe: 0.73, match: num(1.0, 100) },
      ],
    },
    {
      name: "social_login_provider",
      source: "auth",
      weight: 0.12,
      bins: [
        { label: "apple", woe: -0.18, match: eq("apple") },
        { label: "google", woe: 0.02, match: eq("google") },
        { label: "facebook", woe: 0.21, match: eq("facebook") },
        { label: "none", woe: 0.0, match: missing() },
      ],
    },
    {
      name: "bnpl_late_payments_12m",
      source: "ledger",
      weight: 0.81,
      bins: [
        { label: "0", woe: -0.36, match: num(0, 1) },
        { label: "1", woe: 0.44, match: num(1, 2) },
        { label: "2+", woe: 1.12, match: num(2, 99) },
      ],
    },
    {
      name: "months_since_account_open",
      source: "ledger",
      weight: 0.3,
      bins: [
        { label: "<3", woe: 0.47, match: num(0, 3) },
        { label: "3-12", woe: 0.05, match: num(3, 12) },
        { label: "12+", woe: -0.29, match: num(12, 999) },
      ],
    },
    {
      name: "device_os",
      source: "device",
      weight: 0.08,
      bins: [
        { label: "ios", woe: -0.11, match: eq("ios") },
        { label: "android", woe: 0.09, match: eq("android") },
        { label: "web", woe: 0.03, match: missing() },
      ],
    },
  ],
};
