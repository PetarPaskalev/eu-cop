import { createServiceClient } from "@quillon/http";
import { config } from "./config.js";

export const accounts = createServiceClient({ name: "accounts", baseUrl: process.env.ACCOUNTS_URL ?? "http://accounts.quillon.svc.cluster.local:4100", timeoutMs: config.downstreamTimeoutMs ?? 2500 });
export const cards = createServiceClient({ name: "cards", baseUrl: process.env.CARDS_URL ?? "http://cards.quillon.svc.cluster.local:4230", timeoutMs: config.downstreamTimeoutMs ?? 2500 });
export const claims = createServiceClient({ name: "claims", baseUrl: process.env.CLAIMS_URL ?? "http://claims.quillon.svc.cluster.local:4130", timeoutMs: config.downstreamTimeoutMs ?? 2500 });
export const disputes = createServiceClient({ name: "disputes", baseUrl: process.env.DISPUTES_URL ?? "http://disputes.quillon.svc.cluster.local:4390", timeoutMs: config.downstreamTimeoutMs ?? 2500 });
export const documents = createServiceClient({ name: "documents", baseUrl: process.env.DOCUMENTS_URL ?? "http://documents.quillon.svc.cluster.local:4310", timeoutMs: config.downstreamTimeoutMs ?? 2500 });
export const insurancePolicies = createServiceClient({ name: "insurance-policies", baseUrl: process.env.INSURANCE_POLICIES_URL ?? "http://insurance-policies.quillon.svc.cluster.local:4380", timeoutMs: config.downstreamTimeoutMs ?? 2500 });
export const ledger = createServiceClient({ name: "ledger", baseUrl: process.env.LEDGER_URL ?? "http://ledger.quillon.svc.cluster.local:4240", timeoutMs: config.downstreamTimeoutMs ?? 2500 });
export const notifications = createServiceClient({ name: "notifications", baseUrl: process.env.NOTIFICATIONS_URL ?? "http://notifications.quillon.svc.cluster.local:4260", timeoutMs: config.downstreamTimeoutMs ?? 2500 });
export const payments = createServiceClient({ name: "payments", baseUrl: process.env.PAYMENTS_URL ?? "http://payments.quillon.svc.cluster.local:4220", timeoutMs: config.downstreamTimeoutMs ?? 2500 });
export const referrals = createServiceClient({ name: "referrals", baseUrl: process.env.REFERRALS_URL ?? "http://referrals.quillon.svc.cluster.local:4410", timeoutMs: config.downstreamTimeoutMs ?? 2500 });
export const rewards = createServiceClient({ name: "rewards", baseUrl: process.env.REWARDS_URL ?? "http://rewards.quillon.svc.cluster.local:4300", timeoutMs: config.downstreamTimeoutMs ?? 2500 });
export const savings = createServiceClient({ name: "savings", baseUrl: process.env.SAVINGS_URL ?? "http://savings.quillon.svc.cluster.local:4270", timeoutMs: config.downstreamTimeoutMs ?? 2500 });
export const statements = createServiceClient({ name: "statements", baseUrl: process.env.STATEMENTS_URL ?? "http://statements.quillon.svc.cluster.local:4250", timeoutMs: config.downstreamTimeoutMs ?? 2500 });
