export interface Bin {
  label: string;
  woe: number;
  match: (v: number | string | null) => boolean;
}

export interface Feature {
  name: string;
  source: "profile" | "address" | "ledger" | "open_banking" | "bureau" | "device" | "auth";
  weight: number;
  bins: Bin[];
}

export interface Scorecard {
  name: string;
  target: string;
  intercept: number;
  trainedOn: string;
  gini: number;
  features: Feature[];
}

export const num = (lo: number, hi: number) => (v: number | string | null) => typeof v === "number" && v >= lo && v < hi;
export const eq = (x: string) => (v: number | string | null) => v === x;
export const missing = () => (v: number | string | null) => v === null;
