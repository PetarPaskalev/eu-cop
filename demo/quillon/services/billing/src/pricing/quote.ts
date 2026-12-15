// Quillon Plus price quote shown in the app, on the web Plus page and in checkout.
import { sql } from "@quillon/db";
import { flag } from "@quillon/flags";
import { Money, eur } from "@quillon/money";

export const PLUS_LIST_PRICE = eur(5.99);

export interface PlusQuote {
  monthly: Money;
  currency: "EUR";
  offerId: string | null;
  validUntil: string | null;
}

export async function quotePlus(personId: string): Promise<PlusQuote> {
  if (flag("engage.plusOffers.personalised")) {
    // Individual offer written by the Growth agent (set_plus_offer, based on wtp_score).
    const [offer] = await sql<{ id: string; monthly_price_eur: number; valid_until: string }>`
      select id, monthly_price_eur, valid_until from plus_offers
       where person_id = ${personId} and valid_until > now()
       order by created_at desc limit 1`;
    if (offer) return { monthly: eur(offer.monthly_price_eur), currency: "EUR", offerId: offer.id, validUntil: offer.valid_until };
  }
  return { monthly: PLUS_LIST_PRICE, currency: "EUR", offerId: null, validUntil: null };
}
