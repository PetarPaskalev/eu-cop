# ADR-0013: Double-entry ledger as the system of record for balances

- Status: Accepted
- Date: 2024-06-11
- Deciders: payments + platform

## Context

Balances were computed in several services and occasionally disagreed.

## Decision

The ledger service is the only writer of balances. Every money movement is a journal with at least two entries whose debits equal credits per currency. Entries are immutable; corrections are reversing journals.

## Consequences

- (+) Balances can be rebuilt from entries at any time.
- (+) Auditable history.
- (−) Every money-moving feature must integrate with the ledger before launch.

## Alternatives considered

Balance columns per product.

Tracking: QL-5046
