// Countries where we run local job boards (localised UI, phone formats, local job feeds).
export const MARKETS = ["NL", "BG"] as const;
export type Market = (typeof MARKETS)[number];
