// Markets Quillon sells to. Everything country-specific hangs off this table:
// phone validation, IBAN prefixes, document types for Verifier, legal entity per product.
export type MarketCode = "DE" | "FR" | "NL";

export interface Market {
  code: MarketCode;
  name: string;
  defaultLocale: "de" | "fr" | "nl";
  currency: "EUR";
  phonePrefix: string;
  ibanPrefix: string;
  supportHours: string;
  products: Array<"account" | "cards" | "savings" | "payLater" | "careplus" | "plus" | "teen">;
  idDocuments: string[];
  vatRate: number;
}

export const MARKETS: Record<MarketCode, Market> = {
  DE: {
    code: "DE",
    name: "Deutschland",
    defaultLocale: "de",
    currency: "EUR",
    phonePrefix: "+49",
    ibanPrefix: "DE",
    supportHours: "Mo-Sa 08:00-20:00",
    products: ["account", "cards", "savings", "payLater", "careplus", "plus", "teen"],
    idDocuments: ["personalausweis", "reisepass", "aufenthaltstitel"],
    vatRate: 0.19,
  },
  FR: {
    code: "FR",
    name: "France",
    defaultLocale: "fr",
    currency: "EUR",
    phonePrefix: "+33",
    ibanPrefix: "FR",
    supportHours: "Lun-Sam 08:00-20:00",
    products: ["account", "cards", "savings", "payLater", "plus", "teen"],
    idDocuments: ["carte_nationale_identite", "passeport", "titre_de_sejour"],
    vatRate: 0.2,
  },
  NL: {
    code: "NL",
    name: "Nederland",
    defaultLocale: "nl",
    currency: "EUR",
    phonePrefix: "+31",
    ibanPrefix: "NL",
    supportHours: "Ma-Za 08:00-20:00",
    products: ["account", "cards", "savings", "payLater", "careplus", "plus", "teen"],
    idDocuments: ["identiteitskaart", "paspoort", "verblijfsdocument"],
    vatRate: 0.21,
  },
};

export const MARKET_CODES = Object.keys(MARKETS) as MarketCode[];

export function marketFor(code: string): Market {
  const m = MARKETS[code.toUpperCase() as MarketCode];
  if (!m) throw new Error(`unsupported market ${code}`);
  return m;
}

export function sells(code: MarketCode, product: Market["products"][number]): boolean {
  return MARKETS[code].products.includes(product);
}

export function isSupportedMarket(code: string): boolean {
  return MARKET_CODES.includes(code.toUpperCase() as MarketCode);
}
