# ADR-0043: Testing pyramid

- Status: Accepted
- Date: 2026-12-05
- Deciders: architecture review

## Context

Slow end-to-end suites blocked merges for 40 minutes.

## Decision

Domain logic is covered by unit tests, routes by in-process `inject` tests, repositories by database tests behind `QUILLON_DB_TESTS=1`, and a small smoke suite runs after each deploy.

## Consequences

- (+) Fast feedback in pull requests.
- (−) Database tests need Docker in CI.

## Alternatives considered

Mostly end-to-end tests.

Tracking: QL-2157
