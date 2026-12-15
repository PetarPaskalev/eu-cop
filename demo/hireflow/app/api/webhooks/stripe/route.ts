import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { db } from "@/lib/db";
import { stripe } from "@/lib/billing/stripe";
import { candidatePremium } from "@/config/pricing";

export async function POST(req: Request) {
  const sig = req.headers.get("stripe-signature") ?? "";
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(await req.text(), sig, process.env.STRIPE_WEBHOOK_SECRET ?? "");
  } catch {
    return NextResponse.json({ error: "bad signature" }, { status: 400 });
  }

  switch (event.type) {
    case "customer.subscription.created": {
      const sub = event.data.object;
      const userId = sub.metadata.userId;
      if (!userId) break; // employer subscriptions carry companyId instead
      const introEndsAt = new Date(sub.start_date * 1000);
      introEndsAt.setMonth(introEndsAt.getMonth() + candidatePremium.introMonths);
      await db.candidateSubscription.create({
        data: {
          userId,
          status: sub.status,
          introEndsAt,
          autoRenew: sub.metadata.autoRenew === "true",
          stripeCustomerId: String(sub.customer),
          stripeSubscriptionId: sub.id,
        },
      });
      await db.candidateProfile.update({ where: { userId }, data: { premiumUntil: introEndsAt } });
      break;
    }
    case "invoice.paid": {
      // Intro period over and auto-renew on: switch the subscription to the regular price.
      const invoice = event.data.object;
      const subId = String(invoice.parent?.subscription_details?.subscription ?? "");
      const local = subId ? await db.candidateSubscription.findUnique({ where: { stripeSubscriptionId: subId } }) : null;
      if (local?.autoRenew && local.introEndsAt <= new Date()) {
        const sub = await stripe.subscriptions.retrieve(subId);
        await stripe.subscriptions.update(subId, {
          items: [{ id: sub.items.data[0].id, price: process.env.STRIPE_PRICE_PREMIUM_MONTHLY }],
          proration_behavior: "none",
        });
        const until = new Date();
        until.setMonth(until.getMonth() + 1);
        await db.candidateProfile.update({ where: { userId: local.userId }, data: { premiumUntil: until } });
      }
      break;
    }
    case "customer.subscription.deleted": {
      const sub = event.data.object;
      await db.candidateSubscription.updateMany({ where: { stripeSubscriptionId: sub.id }, data: { status: "canceled" } });
      break;
    }
  }
  return NextResponse.json({ received: true });
}
