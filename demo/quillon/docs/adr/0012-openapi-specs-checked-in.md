# ADR-0012: Checked-in OpenAPI specs per service

- Status: Accepted
- Date: 2024-01-04
- Deciders: architecture review

## Context

Partner and mobile teams need a stable, reviewable description of each API.

## Decision

Every service has `openapi/<service>.yaml`. Breaking changes require a new path version (`/v2/...`) and an ADR or RFC. The gateway publishes the merged spec to the internal developer portal.

## Consequences

- (+) API changes are visible in code review.
- (−) Specs can lag behind for internal-only endpoints.

## Alternatives considered

Runtime-generated specs only.

Tracking: QL-7693
