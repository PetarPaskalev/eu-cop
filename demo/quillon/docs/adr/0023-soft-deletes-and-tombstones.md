# ADR-0023: Soft deletes with tombstones

- Status: Accepted
- Date: 2025-08-27
- Deciders: payments + platform

## Context

Hard deletes broke references from ledger journals and audit events.

## Decision

Rows are soft-deleted with `deleted_at`. List and get queries filter them out. A scheduled job purges tombstones once no retention rule applies to them; the purge job is owned by each service.

## Consequences

- (+) References stay intact.
- (−) Every query must filter on `deleted_at`; repositories enforce this.

## Alternatives considered

Hard deletes with cascade.

Tracking: QL-9446
