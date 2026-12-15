# ADR-0021: OpenTelemetry tracing

- Status: Accepted
- Date: 2025-10-13
- Deciders: architecture review

## Context

Latency investigations across the BFF and four downstream services took days.

## Decision

Services export traces with OpenTelemetry to the in-cluster collector. The collector samples 10% of successful requests and 100% of errors and forwards them to the tracing backend in the same region.

## Consequences

- (+) End-to-end latency breakdowns.
- (−) Sampling can hide rare slow paths.

## Alternatives considered

Vendor-specific agents.

Tracking: QL-7465
