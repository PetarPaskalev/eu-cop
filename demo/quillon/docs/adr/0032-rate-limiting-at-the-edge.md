# ADR-0032: Rate limiting at the edge

- Status: Accepted
- Date: 2025-05-09
- Deciders: payments + platform

## Context

Credential-stuffing bursts hit the login endpoint.

## Decision

AWS WAF enforces per-IP rate limits in front of the BFF; the BFF applies per-principal limits for expensive endpoints. Limits are configured in Terraform.

## Consequences

- (+) Abuse stopped before reaching services.
- (−) Shared IPs (offices, carriers) need allow-listing.

## Alternatives considered

Per-service rate limiting.

Tracking: QL-3234
