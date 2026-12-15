import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireUser, signOut } from "@/lib/auth";
import { stripe } from "@/lib/billing/stripe";

/** Soft-delete; the nightly purge hard-deletes after the grace period. */
export async function POST(req: Request) {
  const user = await requireUser();
  const sub = await db.candidateSubscription.findUnique({ where: { userId: user.id } });
  if (sub && sub.status === "active") await stripe.subscriptions.cancel(sub.stripeSubscriptionId);
  await db.candidateProfile.updateMany({ where: { userId: user.id }, data: { isPublic: false } });
  await db.user.update({ where: { id: user.id }, data: { deletedAt: new Date() } });
  await signOut({ redirect: false });
  return NextResponse.redirect(new URL("/", req.url), 303);
}
