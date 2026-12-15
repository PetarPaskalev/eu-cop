// Settlement workflow for Care+ claims. Triggered by claims.submitted and by the 15-minute sweeper.
import { flag, flagValue } from "@quillon/flags";
import { sql } from "@quillon/db";
import { events } from "@quillon/events";
import { extractInvoice } from "@quillon/medcodes";
import { runAgent } from "@quillon/llm";
import { renderLetter } from "../letters/render";

type Outcome = "approved" | "partially_approved" | "denied" | "escalated";

interface Decision {
  outcome: Outcome;
  approveEur: number;
  denialReasons: string[];
  score: number;
}

export async function settle(claimId: string): Promise<Decision> {
  const [claim] = await sql<{ id: string; policy_id: string; amount_eur: number; insured_id: string; locale: string }>`
    select c.id, c.policy_id, c.amount_eur, p.insured_id, pr.locale
      from claims c join policies p on p.id = c.policy_id join profiles pr on pr.id = p.insured_id
     where c.id = ${claimId}`;

  const docs = await sql<{ id: string; object_key: string }>`select id, object_key from claim_documents where claim_id = ${claimId}`;
  const extraction = await Promise.all(docs.map((d) => extractInvoice(d.object_key)));

  const ceiling = flagValue("claims.adjuster.ceilingEur", 0);
  if (!flag("claims.adjuster.autonomous") || claim.amount_eur > ceiling) {
    await sql`update claims set status = 'handler_queue' where id = ${claimId}`;
    return { outcome: "escalated", approveEur: 0, denialReasons: [], score: 0 };
  }

  const decision = (await runAgent("adjuster", { claim, extraction })) as Decision;

  await sql`
    insert into claim_decisions (claim_id, outcome, approve_eur, denial_reasons, diagnosis_codes, score, decided_by)
    values (${claimId}, ${decision.outcome}, ${decision.approveEur}, ${decision.denialReasons},
            ${extraction.flatMap((e) => e.diagnoses.map((d) => d.icd10))}, ${decision.score}, 'adjuster')`;

  if (decision.outcome === "denied" && !flag("claims.adjuster.handlerQueueForDenials")) {
    // Final: closes the claim and informs the customer. No handler sign-off (COV-402).
    await sql`update claims set status = 'closed_denied', closed_at = now() where id = ${claimId}`;
    await renderLetter(claimId, "settlement_denied", claim.locale);
    await events.emit("claims.closed", { claimId, outcome: "denied" });
    return decision;
  }

  await sql`update claims set status = ${decision.outcome === "approved" ? "approved" : "partially_approved"} where id = ${claimId}`;
  await events.emit("claims.payout.requested", { claimId, amountEur: decision.approveEur });
  await renderLetter(claimId, decision.outcome === "approved" ? "settlement_approved" : "settlement_partial", claim.locale);
  return decision;
}
