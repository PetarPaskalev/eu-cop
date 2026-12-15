import useSWR from "swr";
import { bff } from "./client";

export interface CoachingRow {
  staff_id: string;
  display_name: string;
  day: string;
  calls: number;
  frustrated_share: number;
  stressed_share: number;
  bored_share: number;
  enthusiastic_share: number;
  mean_valence: number | null;
  mean_arousal: number | null;
  handle_seconds: number | null;
  hold_seconds: number | null;
  [k: string]: unknown;
}

export function useCoachingBoard(team: string, from: string, to: string) {
  return useSWR<CoachingRow[]>(`/ops/workforce/quality/teams/${team}/coaching?from=${from}&to=${to}`, (u: string) => bff.get(u));
}

export async function flagForCoaching(staffId: string, reason: string, note?: string) {
  return bff.post(`/ops/workforce/quality/staff/${staffId}/coaching-flags`, { reason, note });
}
