# ADR-0015: Card issuing through an issuer-processor

- Status: Accepted
- Date: 2024-04-25
- Deciders: platform guild

## Context

Building our own authorisation stack is out of scope for the next two years.

## Decision

Card authorisations are handled by our issuer-processor; the cards service receives authorisation and clearing webhooks, applies card controls synchronously within 250 ms, and books the result through the ledger.

## Consequences

- (+) Faster time to market.
- (−) Latency budget for card controls is tight.

## Alternatives considered

In-house processing.

Tracking: QL-3300
