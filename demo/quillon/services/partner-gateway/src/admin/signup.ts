// Partner console self-signup: creates a pending tenant and its first admin user.
// The admin is a bank employee signing up on behalf of the bank; they must be an authorised signatory.
import { z } from "zod";
import { sql } from "@quillon/db";

export const PartnerAdminSignup = z.object({
  bankLegalName: z.string().min(2),
  lei: z.string().regex(/^[A-Z0-9]{18}\d{2}$/, "LEI must have 20 characters"),
  adminName: z.string().min(2),
  adminWorkEmail: z.string().email(),
  adminIsAdult: z.literal(true, { message: "The admin must be at least 18 and authorised to sign for the bank" }),
  authorisedSignatory: z.literal(true),
});

export async function signupPartnerAdmin(input: unknown) {
  const body = PartnerAdminSignup.parse(input);
  const domain = body.adminWorkEmail.split("@")[1];
  const [tenant] = await sql<{ id: string }>`
    insert into tenants (legal_name, lei, email_domain, status, share_for_model_improvement)
    values (${body.bankLegalName}, ${body.lei}, ${domain}, 'pending_review', true) returning id`;
  await sql`insert into partner_admins (tenant_id, name, email, role) values (${tenant.id}, ${body.adminName}, ${body.adminWorkEmail}, 'owner')`;
  return { tenantId: tenant.id, status: "pending_review" };
}
