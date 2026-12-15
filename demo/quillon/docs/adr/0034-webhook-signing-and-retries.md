# ADR-0034: Signed webhooks with exponential retries

- Status: Accepted
- Date: 2025-03-23
- Deciders: payments + platform

## Context

Partners reported missed and spoofed webhook calls.

## Decision

Outbound webhooks are signed with HMAC-SHA256 over the timestamp and body. Deliveries retry with exponential backoff for 24 hours, then move to `dead` and alert the owning team.

## Consequences

- (+) Partners can verify origin.
- (+) Predictable retry behaviour.
- (−) Signing keys need rotation tooling.

## Alternatives considered

mTLS per partner.

Tracking: QL-5434
