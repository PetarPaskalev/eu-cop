// POST /v1/limits/decide - called by checkout, by the 30-day recheck job and by partner CreditWidgets.
import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { flag, flagValue } from "@quillon/flags";
import { bnplV7, probabilityOfDefault } from "@quillon/scorecard";
import { sql } from "@quillon/db";
import { events } from "@quillon/events";
import { assembleSnapshot } from "../features/assemble";
import { runCreditCopilot } from "../agent/creditCopilot";

const DecideBody = z.object({
  customerId: z.string().uuid(),
  tenant: z.string().default("quillon"),
  trigger: z.enum(["application", "recheck", "missed_instalment", "partner_widget"]),
  basketEur: z.number().nonnegative().optional(),
});

const limits: FastifyPluginAsync = async (app) => {
  app.post("/v1/limits/decide", async (req, reply) => {
    const body = DecideBody.parse(req.body);
    const snapshot = await assembleSnapshot(body.customerId, body.tenant);
    const pd = probabilityOfDefault(bnplV7, snapshot as unknown as Record<string, number | string | null>);

    const decision = await runCreditCopilot({ snapshot, pd, basketEur: body.basketEur, trigger: body.trigger });

    if (flag("lending.limits.autoApply")) {
      await sql`
        update pay_later_accounts
           set limit_eur = ${decision.limitEur}, limit_decided_by = 'credit-copilot', limit_updated_at = now()
         where customer_id = ${body.customerId} and tenant = ${body.tenant}`;
      await events.emit("lending.limit.changed", { ...decision, customerId: body.customerId, tenant: body.tenant });
    } else if (flagValue("lending.limits.reviewQueue", false)) {
      await sql`insert into limit_review_queue (customer_id, tenant, proposed_limit_eur, reasons) values (${body.customerId}, ${body.tenant}, ${decision.limitEur}, ${decision.reasonCodes})`;
    }

    // Reason codes stay internal (policy: show_reasons=false). The customer only gets the new number.
    return reply.send({ limitEur: decision.limitEur, status: decision.limitEur === 0 ? "declined" : "approved" });
  });

  app.get("/v1/limits/:customerId", async (req) => {
    const { customerId } = req.params as { customerId: string };
    const [row] = await sql`select limit_eur, limit_updated_at from pay_later_accounts where customer_id = ${customerId}`;
    return row ?? { limit_eur: 0 };
  });
};

export default limits;
