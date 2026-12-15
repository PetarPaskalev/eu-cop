import { bffServer } from "./server";

export const billing = {
  quote: (token: string) => bffServer(token).get<{ monthly: { amount: number }; offerId: string | null }>("/billing/v1/plus/quote"),
  subscription: (token: string) =>
    bffServer(token).get<{ status: string; monthlyPriceEur: number; currentPeriodEnd: string }>("/billing/v1/plus/subscription"),
};
