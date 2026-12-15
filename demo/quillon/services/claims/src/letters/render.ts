import { sql } from "@quillon/db";
import { renderPdf } from "@quillon/documents-client";
import { t } from "@quillon/i18n";

export async function renderLetter(claimId: string, template: "settlement_approved" | "settlement_partial" | "settlement_denied", locale: string) {
  const [d] = await sql`select outcome, approve_eur, denial_reasons from claim_decisions where claim_id = ${claimId} order by created_at desc limit 1`;
  const pdf = await renderPdf(`claims/${template}`, {
    locale,
    title: t(locale, `claims.letters.${template}.title`),
    approveEur: d?.approve_eur ?? 0,
    reasons: (d?.denial_reasons ?? []).map((r: string) => t(locale, `claims.denialReasons.${r}`)),
  });
  await sql`insert into inbox_messages (claim_id, kind, pdf_object_key) values (${claimId}, ${template}, ${pdf.key})`;
}
