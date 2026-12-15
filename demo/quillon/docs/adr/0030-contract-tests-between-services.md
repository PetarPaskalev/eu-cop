# ADR-0030: Contract tests between services

- Status: Accepted
- Date: 2025-07-22
- Deciders: platform guild

## Context

A renamed field in a downstream service broke the BFF in production.

## Decision

Consumers publish expectations against the provider's OpenAPI spec; providers run them in CI. A failing contract blocks the provider's merge.

## Consequences

- (+) Breaking changes caught before deploy.
- (−) Test maintenance for every consumer.

## Alternatives considered

End-to-end tests only.

Tracking: QL-4844
