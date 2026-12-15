# ADR-0014: SEPA Instant through the sponsor bank

- Status: Accepted
- Date: 2024-11-18
- Deciders: app platform

## Context

Customers expect transfers to arrive in seconds, and the Instant Payments Regulation makes SCT Inst a baseline.

## Decision

Outgoing transfers default to `sepa_inst` and fall back to `sepa_ct` when the receiving bank is unreachable. Verification of payee runs before submission and its result is stored on the beneficiary (`name_check`).

## Consequences

- (+) Fast transfers with name checks.
- (−) Instant rails need 24/7 on-call for the payments team.

## Alternatives considered

Batch SCT only.

Tracking: QL-2387
