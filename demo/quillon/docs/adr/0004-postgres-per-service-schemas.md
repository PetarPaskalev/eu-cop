# ADR-0004: One Postgres schema per service

- Status: Accepted
- Date: 2024-09-02
- Deciders: app platform

## Context

Services were reading each other's tables, which made every migration a cross-team negotiation.

## Decision

Each service owns exactly one schema and connects with a role that has privileges on that schema only. Other services get data through APIs or events. Shared reference data is replicated via events, not joins.

## Consequences

- (+) Clear ownership; migrations stay local.
- (+) Roles make accidental coupling fail loudly.
- (−) Reporting needs a separate read path (ADR-0025).

## Alternatives considered

Separate database clusters per service (too costly at our size).

Tracking: QL-8635
