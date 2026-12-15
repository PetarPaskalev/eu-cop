import { setRequestLocale } from "next-intl/server";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { employerPlans, employerBilling, formatEUR, type EmployerPlanId } from "@/config/pricing";
import { isReverseCharge } from "@/lib/validation/vat";

export default async function EmployerBillingPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const user = await requireUser();
  const { company } = await db.companyMember.findFirstOrThrow({ where: { userId: user.id }, include: { company: true } });
  const plan = employerPlans[company.plan as EmployerPlanId];
  const annual = (plan.pricePerSeatMonthly ?? 0) * 12 * company.seats;

  return (
    <div className="max-w-xl space-y-4 rounded-xl bg-white p-6 shadow-sm">
      <h1 className="text-xl font-bold">Billing</h1>
      <p>{plan.name} · {company.seats} seats · {formatEUR(annual, locale)} / year excl. VAT</p>
      <p className="text-sm text-slate-500">
        Invoiced to {company.legalName} ({company.vatId}){isReverseCharge(company.vatId) ? " · VAT reverse charged" : " · 21% VAT"}
      </p>
      <p className="text-sm text-slate-500">
        {employerBilling.autoRenew
          ? `Renews automatically each year. Give notice at least ${employerBilling.renewalNoticeDays} days before renewal to cancel.`
          : "Does not renew automatically."}
      </p>
      <a href="mailto:billing@hireflow.eu" className="btn-secondary inline-block">Change seats or billing details</a>
    </div>
  );
}
