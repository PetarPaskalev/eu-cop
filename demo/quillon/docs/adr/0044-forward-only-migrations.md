# ADR-0044: Forward-only database migrations

- Status: Accepted
- Date: 2026-05-12
- Deciders: payments + platform

## Context

Down migrations were never tested and failed when needed.

## Decision

Migrations in `db/migrations` are forward-only and must be backwards compatible with the previous release (expand/contract). Destructive changes ship in a later release than the code that stops using a column.

## Consequences

- (+) Safe rolling deploys.
- (−) Some changes take two releases.

## Alternatives considered

Reversible migrations.

Tracking: QL-3346
