# ADR-0035: Statement generation pipeline

- Status: Accepted
- Date: 2025-08-03
- Deciders: payments + platform

## Context

Month-end statement generation overloaded the ledger database.

## Decision

Statements are generated from ledger snapshots on a read replica, rendered to PDF by the documents service and stored in the statements bucket. Statements are kept for the statutory bookkeeping period.

## Consequences

- (+) Month-end no longer affects card authorisations.
- (−) Snapshots add a few minutes of delay.

## Alternatives considered

On-demand generation.

Tracking: QL-8026
