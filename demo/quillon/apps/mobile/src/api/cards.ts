import { http } from "./http";

export interface Card {
  id: string;
  account_id: string;
  product: "debit_virtual" | "debit_physical" | "debit_metal";
  last4: string;
  expiry_month: number;
  expiry_year: number;
  network: "mastercard" | "visa";
  status: "ordered" | "active" | "frozen" | "blocked" | "expired";
  created_at: string;
}

export const listCards = (q: { cursor?: string; limit?: number }) =>
  http.get<{ items: Card[]; next_cursor: string | null }>("/cards/v1/cards", q);
export const getCard = (id: string) => http.get<Card>(`/cards/v1/cards/${id}`);

export interface CardControl {
  id: string;
  card_id: string;
  online_payments: boolean;
  contactless: boolean;
  atm_withdrawals: boolean;
  abroad: boolean;
  daily_spend_cents: number;
  created_at: string;
}

export const listCardControls = (q: { cursor?: string; limit?: number }) =>
  http.get<{ items: CardControl[]; next_cursor: string | null }>("/cards/v1/card-controls", q);
export const getCardControl = (id: string) => http.get<CardControl>(`/cards/v1/card-controls/${id}`);

export interface CardOrder {
  id: string;
  card_id: string;
  address_id: string;
  carrier: "dhl" | "postnl" | "deutsche_post";
  tracking_number: string | null;
  status: "requested" | "produced" | "shipped" | "delivered" | "returned";
  created_at: string;
}

export const listCardOrders = (q: { cursor?: string; limit?: number }) =>
  http.get<{ items: CardOrder[]; next_cursor: string | null }>("/cards/v1/card-orders", q);
export const getCardOrder = (id: string) => http.get<CardOrder>(`/cards/v1/card-orders/${id}`);
