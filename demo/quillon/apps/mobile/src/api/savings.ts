import { http } from "./http";

export interface Goal {
  id: string;
  profile_id: string;
  name: string;
  target_cents: number;
  saved_cents: number;
  currency: string;
  target_date: string | null;
  status: "active" | "reached" | "archived";
  created_at: string;
}

export const listGoals = (q: { cursor?: string; limit?: number }) =>
  http.get<{ items: Goal[]; next_cursor: string | null }>("/savings/v1/goals", q);
export const getGoal = (id: string) => http.get<Goal>(`/savings/v1/goals/${id}`);

export interface Vault {
  id: string;
  profile_id: string;
  iban: string | null;
  interest_bps: number;
  opened_on: string;
  status: "open" | "closing" | "closed";
  created_at: string;
}

export const listVaults = (q: { cursor?: string; limit?: number }) =>
  http.get<{ items: Vault[]; next_cursor: string | null }>("/savings/v1/vaults", q);
export const getVault = (id: string) => http.get<Vault>(`/savings/v1/vaults/${id}`);

export interface InterestAccrual {
  id: string;
  vault_id: string;
  accrual_date: string;
  rate_bps: number;
  amount_cents: number;
  currency: string;
  posted: boolean;
  created_at: string;
}

export const listInterestAccruals = (q: { cursor?: string; limit?: number }) =>
  http.get<{ items: InterestAccrual[]; next_cursor: string | null }>("/savings/v1/interest-accruals", q);
export const getInterestAccrual = (id: string) => http.get<InterestAccrual>(`/savings/v1/interest-accruals/${id}`);
