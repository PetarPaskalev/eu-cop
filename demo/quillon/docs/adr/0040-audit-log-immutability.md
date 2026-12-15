# ADR-0040: Immutable audit log

- Status: Accepted
- Date: 2026-09-11
- Deciders: payments + platform

## Context

Internal reviews need proof of who accessed or changed what.

## Decision

Audit events are append-only, partitioned monthly, and exported to an S3 bucket with object lock. Staff access to customer data is always written to the audit log by the BFF.

## Consequences

- (+) Tamper-evident history.
- (−) Storage grows steadily; partitions are archived after 13 months.

## Alternatives considered

Database triggers only.

Tracking: QL-6362
