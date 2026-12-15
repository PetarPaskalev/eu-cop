import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { stripe } from "@/lib/billing/stripe";
import { candidatePremium } from "@/config/pricing";

const Body = z.object({ autoRenew: z.boolean(), locale: z.enum(["en", "nl", "bg"]) });

/**
 * Candidate Premium checkout (Stripe Checkout, subscription mode).
 * Intro price for `introMonths`, then either the regular monthly price (autoRenew)
 * or the subscription ends at the end of the intro period.
 */
export async function POST(req: Request) {
  const user = await requireUser();
  const { autoRenew, locale } = Body.parse(await req.json());
  const base = process.env.NEXT_PUBLIC_APP_URL;

  const introEnd = new Date();
  introEnd.setMonth(introEnd.getMonth() + candidatePremium.introMonths);

  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    customer_email: user.email,
    locale: locale === "bg" ? "bg" : locale,
    line_items: [{ price: process.env.STRIPE_PRICE_PREMIUM_INTRO, quantity: 1 }],
    subscription_data: {
      metadata: { userId: user.id, autoRenew: String(autoRenew) },
      // Without auto-renew the subscription simply stops after the intro months.
      ...(autoRenew ? {} : { cancel_at: Math.floor(introEnd.getTime() / 1000) }),
    },
    automatic_tax: { enabled: true },
    success_url: `${base}/${locale}/account/subscription?welcome=1`,
    cancel_url: `${base}/${locale}/premium`,
  });

  await db.consentRecord.create({
    data: { userId: user.id, purpose: "premium-auto-renew", granted: autoRenew, version: 1 },
  });
  return NextResponse.json({ url: session.url });
}
