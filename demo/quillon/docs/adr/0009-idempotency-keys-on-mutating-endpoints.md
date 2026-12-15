# ADR-0009: Idempotency keys on mutating endpoints

- Status: Accepted
- Date: 2024-10-10
- Deciders: app platform

## Context

Mobile clients on flaky connections retried POST requests and created duplicate transfers and card orders.

## Decision

Every POST that creates a resource requires an `Idempotency-Key` header. The key is stored with the row; a repeat within 24 hours returns the original response with status 200 instead of creating a duplicate.

## Consequences

- (+) Safe retries for clients and the BFF.
- (−) Keys must be generated client-side and persisted until the request succeeds.

## Alternatives considered

Natural-key deduplication per resource (not always available).

Tracking: QL-3547
