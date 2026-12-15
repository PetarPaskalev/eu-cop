import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { sql } from "@quillon/db";
import { quotePlus } from "../pricing/quote";
import { stripe } from "../clients/stripe";

const plus: FastifyPluginAsync = async (app) => {
  app.get("/v1/plus/quote", async (req) => quotePlus(req.user.id));

  app.post("/v1/plus/subscribe", async (req) => {
    const body = z.object({ paymentMethodId: z.string() }).parse(req.body);
    const quote = await quotePlus(req.user.id);
    const sub = await stripe.subscriptions.create({
      customer: req.user.stripeCustomerId,
      items: [{ price_data: { currency: "eur", unit_amount: quote.monthly.cents, recurring: { interval: "month" }, product: "prod_plus" } }],
      default_payment_method: body.paymentMethodId,
    });
    await sql`insert into plus_subscriptions (id, person_id, stripe_id, monthly_price_eur, offer_id, status, started_at, current_period_end)
              values (gen_random_uuid(), ${req.user.id}, ${sub.id}, ${quote.monthly.amount}, ${quote.offerId}, 'active', now(), to_timestamp(${sub.current_period_end}))`;
    return { status: "active" };
  });

  app.post("/v1/plus/pause", async (req) => {
    await sql`update plus_subscriptions set status = 'paused', paused_until = now() + interval '1 month' where person_id = ${req.user.id} and status = 'active'`;
    return { status: "paused" };
  });
};

export default plus;
