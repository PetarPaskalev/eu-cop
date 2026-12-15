# ADR-0028: Design system in `@quillon/ui`

- Status: Accepted
- Date: 2025-09-08
- Deciders: app platform

## Context

Buttons and tables looked different on every screen.

## Decision

Shared components and tokens live in `packages/ui`. Components are unstyled-by-default React with CSS variables so the partner console can theme them.

## Consequences

- (+) Consistent UI and accessibility fixes in one place.
- (−) Component API changes ripple through apps.

## Alternatives considered

Third-party component library.

Tracking: QL-9567
