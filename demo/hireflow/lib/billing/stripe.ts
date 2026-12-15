import Stripe from "stripe";
import { isReverseCharge, normalizeVat } from "@/lib/validation/vat";

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY ?? "", { apiVersion: "2025-10-29.clover" });

export async function ensureCompanyCustomer(c: {
  id: string; legalName: string; billingEmail: string; billingAddress: string; vatId: string; country: string;
}) {
  const customer = await stripe.customers.create({
    name: c.legalName,
    email: c.billingEmail,
    address: { line1: c.billingAddress, country: c.country },
    tax_exempt: isReverseCharge(c.vatId) ? "reverse" : "none",
    metadata: { companyId: c.id },
  });
  await stripe.customers.createTaxId(customer.id, { type: "eu_vat", value: normalizeVat(c.vatId) });
  return customer;
}

export async function verifyVatWithVies(vatId: string): Promise<boolean> {
  const vat = normalizeVat(vatId);
  const res = await fetch(
    `https://ec.europa.eu/taxation_customs/vies/rest-api/ms/${vat.slice(0, 2)}/vat/${vat.slice(2)}`,
  );
  if (!res.ok) return false;
  const body = (await res.json()) as { isValid?: boolean };
  return body.isValid === true;
}
