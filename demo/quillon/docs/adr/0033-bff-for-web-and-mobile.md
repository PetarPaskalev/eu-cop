# ADR-0033: Backend-for-frontend for web and mobile

- Status: Accepted
- Date: 2025-10-16
- Deciders: platform guild

## Context

Screens needed data from up to six services, causing waterfalls on mobile networks.

## Decision

`gateway-bff` aggregates downstream calls per screen, degrades to partial responses when a dependency fails, and is the only service exposed to the apps.

## Consequences

- (+) One round trip per screen.
- (−) The BFF must not accumulate business logic.

## Alternatives considered

GraphQL federation.

Tracking: QL-6280
