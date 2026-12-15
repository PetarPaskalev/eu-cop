import type { MarketCode } from "@quillon/config";
import * as de from "./de";
import * as fr from "./fr";
import * as nl from "./nl";
export { isValidIban } from "./iban";

const BY_MARKET = { DE: de, FR: fr, NL: nl } satisfies Record<MarketCode, { isValidPhone(p: string): boolean; isValidPostcode(p: string): boolean }>;

export function isValidPhone(market: MarketCode, phone: string): boolean {
  return BY_MARKET[market].isValidPhone(phone);
}

export function isValidPostcode(market: MarketCode, postcode: string): boolean {
  return BY_MARKET[market].isValidPostcode(postcode);
}
