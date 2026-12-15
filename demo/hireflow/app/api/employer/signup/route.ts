import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { isValidVatFormat, normalizeVat } from "@/lib/validation/vat";
import { ensureCompanyCustomer, verifyVatWithVies } from "@/lib/billing/stripe";
import { MARKETS } from "@/config/markets";

const DPA_VERSION = "2026-03";

const Body = z.object({
  companyName: z.string().min(2),
  legalName: z.string().min(2),
  vatId: z.string().refine(isValidVatFormat, "invalid VAT"),
  country: z.enum(MARKETS),
  billingEmail: z.email(),
  billingAddress: z.string().min(5),
  seats: z.number().int().min(1).max(500),
  // Signing up binds the company to a paid contract: the person must be an adult
  // with authority to sign. This is a contract-capacity check, not a consent age gate.
  authority: z.literal(true),
  dpa: z.literal(true),
});

export async function POST(req: Request) {
  const user = await requireUser();
  const parsed = Body.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues }, { status: 400 });
  const b = parsed.data;

  const company = await db.company.create({
    data: {
      name: b.companyName,
      legalName: b.legalName,
      vatId: normalizeVat(b.vatId),
      country: b.country,
      billingEmail: b.billingEmail,
      billingAddress: b.billingAddress,
      seats: b.seats,
      dpaAcceptedAt: new Date(),
      dpaVersion: DPA_VERSION,
      members: { create: { userId: user.id, role: "EMPLOYER_ADMIN" } },
    },
  });
  await db.user.update({ where: { id: user.id }, data: { role: "EMPLOYER_ADMIN" } });

  const customer = await ensureCompanyCustomer(company);
  await db.company.update({ where: { id: company.id }, data: { stripeCustomerId: customer.id } });
  void verifyVatWithVies(company.vatId).then((ok) => {
    if (!ok) console.warn("[vies] VAT not confirmed", company.id);
  });

  return NextResponse.json({ id: company.id });
}
