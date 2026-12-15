// Copied from engine/src/canary.ts on 2026-12-15 (contract.ts imports it).
// The answer-key canary. Built at runtime so EU Cop's own source never contains it (it can audit itself).
export const CANARY = ["EUCOP", "CANARY", "7f3a9c"].join("-");
