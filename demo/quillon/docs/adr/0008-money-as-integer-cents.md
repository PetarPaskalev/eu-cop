# ADR-0008: Money as integer cents

- Status: Accepted
- Date: 2024-05-03
- Deciders: platform guild

## Context

Floating-point rounding produced one-cent differences between the ledger and statements.

## Decision

All amounts are stored and transported as integer cents with an explicit ISO 4217 currency. `@quillon/money` provides allocation and half-even rounding. Formatting happens only at the edge.

## Consequences

- (+) Exact arithmetic; reconciliations balance.
- (−) Every API field name ends in `_cents`, which some partners find unusual.

## Alternatives considered

Decimal strings (more parsing at every boundary).

Tracking: QL-6388
