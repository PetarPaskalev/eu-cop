# Architecture overview

Quillon is a set of small services behind a backend-for-frontend (`gateway-bff`). Web (`apps/web`), mobile (`apps/mobile`) and the partner console (`apps/partner-console`) talk only to the BFF or the partner gateway. Services own their data (ADR-0004) and communicate through HTTP for queries and Kafka events for state changes (ADR-0005, ADR-0006).

## Services

| Service | Owner | Port | Language | Purpose |
|---|---|---|---|---|
| `accounts` | core-identity | 4100 | TypeScript | Customer profiles, devices, sessions and addresses. |
| `identity` | core-identity | 4110 | TypeScript | Verification case tracking and address checks. |
| `lending-core` | lending | 4120 | TypeScript | Pay-later plans, instalments and merchant agreements. |
| `claims` | insurance | 4130 | TypeScript | Insurance claim intake, notes and payouts. |
| `billing` | revenue | 4140 | TypeScript | Invoices, payment methods, credit notes and VAT rates. |
| `engage` | lifecycle | 4150 | TypeScript | Template, journey and content-block management (authoring only). |
| `memory` | platform-data | 4160 | TypeScript | Namespace and index configuration for the internal vector store. |
| `telephony` | customer-care | 4170 | TypeScript | Call records, phone numbers, IVR menus and queues. |
| `workforce` | customer-care | 4180 | TypeScript | Staff, shifts, skills, schedules and human QA scorecards. |
| `support-desk` | customer-care | 4190 | TypeScript | Tickets, macros, SLA policies and tags. |
| `fraud` | risk-ops | 4200 | Python | Fraud alerts, rules and analyst cases. |
| `partner-gateway` | partners | 4210 | TypeScript | Partner tenants, API clients, webhook configs and usage metering. |
| `payments` | payments | 4220 | TypeScript | SEPA credit transfers, payees, standing orders and direct-debit mandates. |
| `cards` | cards | 4230 | TypeScript | Card lifecycle, controls, wallet tokens and card orders. |
| `ledger` | finance-eng | 4240 | TypeScript | Double-entry ledger: accounts, journals, entries and balances. |
| `statements` | finance-eng | 4250 | TypeScript | Monthly account statements and statement exports. |
| `notifications` | lifecycle | 4260 | TypeScript | Transactional push, in-app and e-mail delivery. |
| `savings` | savings | 4270 | TypeScript | Savings goals, round-ups, vaults and interest accrual. |
| `budgeting` | money-mgmt | 4280 | TypeScript | Monthly budgets, spending categories and categorisation rules. |
| `merchants` | money-mgmt | 4290 | TypeScript | Merchant directory, MCC mappings and logos. |
| `rewards` | money-mgmt | 4300 | TypeScript | Cashback rules, redemptions and reward tiers. |
| `documents` | platform | 4310 | TypeScript | Customer document storage metadata and document templates. |
| `audit-log` | platform | 4320 | TypeScript | Append-only audit events and audit exports for internal review. |
| `search` | platform | 4330 | TypeScript | Search index lifecycle and synonym sets. |
| `scheduler` | platform | 4340 | TypeScript | Cron-like job definitions and job runs. |
| `webhooks` | partners | 4350 | TypeScript | Outbound webhook endpoints and delivery attempts. |
| `fx` | payments | 4360 | Python | Reference FX rates, quotes and conversions. |
| `open-banking` | money-mgmt | 4370 | TypeScript | PSD2 account-information connections, institutions and sync runs. |
| `insurance-policies` | insurance | 4380 | TypeScript | Policy administration: policies, coverages, endorsements and policy documents. |
| `disputes` | cards | 4390 | TypeScript | Card disputes, chargebacks and evidence items. |
| `tax-reports` | finance-eng | 4400 | Python | Annual interest statements and withholding records. |
| `referrals` | growth-eng | 4410 | TypeScript | Referral codes and referral payouts. |
| `reporting` | finance-eng | 4420 | Python | Internal finance reporting datasets and dashboards. |
| `gateway-bff` | app-platform | 4000 | TypeScript | Backend-for-frontend aggregating downstream services for web and mobile. |

## Request path

```
app → edge (WAF, TLS) → gateway-bff → service → Postgres
                                  ↘ outbox → MSK → consumers
```

## Environments

| Environment | Cluster | Data |
|---|---|---|
| local | docker compose | seed fixtures |
| staging | `quillon-staging` (eu-central-1) | synthetic data only |
| production | `quillon-production` (eu-central-1, 3 AZ) | customer data |
