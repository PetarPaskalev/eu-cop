// All prices in EUR, VAT exclusive for employers (B2B, reverse charge where applicable)
// and VAT inclusive for candidates (consumer prices must show the total).

export type EmployerPlanId = "starter" | "scale" | "enterprise";

export const employerPlans: Record<EmployerPlanId, {
  name: string;
  pricePerSeatMonthly: number | null;
  minSeats: number;
  features: string[];
}> = {
  starter: {
    name: "Starter",
    pricePerSeatMonthly: 49,
    minSeats: 1,
    features: ["5 active jobs", "Match Score shortlisting", "Job-ad wording assistant", "Email support"],
  },
  scale: {
    name: "Scale",
    pricePerSeatMonthly: 89,
    minSeats: 3,
    features: ["Unlimited jobs", "Async video interviews", "Auto-screening rules", "ATS export", "Priority support"],
  },
  enterprise: {
    name: "Enterprise",
    pricePerSeatMonthly: null,
    minSeats: 25,
    features: ["SSO / SCIM", "Custom DPA", "Dedicated CSM", "EU data residency report"],
  },
};

// Employer subscriptions are annual contracts invoiced up front.
export const employerBilling = {
  interval: "year" as const,
  autoRenew: true,
  renewalNoticeDays: 30,
  paymentTermsDays: 14,
};

export const candidatePremium = {
  id: "premium",
  monthlyPrice: 9.99,
  introPrice: 5.99,
  introMonths: 3,
  vatIncluded: true,
  perks: [
    "Appear first in recruiter searches",
    "See who viewed your profile",
    "Unlimited Mila coaching sessions",
    "CV review by Mila within 24h",
  ],
};

export function formatEUR(amount: number, locale: string): string {
  return new Intl.NumberFormat(locale === "en" ? "en-IE" : locale, { style: "currency", currency: "EUR" }).format(amount);
}
