# ADR-0045: Disaster recovery in eu-west-1

- Status: Accepted
- Date: 2026-10-19
- Deciders: payments + platform

## Context

We need a documented recovery path if eu-central-1 becomes unavailable.

## Decision

RDS backups and the statements and documents buckets are replicated to eu-west-1. Recovery time objective is 8 hours, recovery point objective 15 minutes. Failover is a manual, rehearsed procedure.

## Consequences

- (+) Recovery stays within the EU.
- (−) DR rehearsals take a day per half-year.

## Alternatives considered

Active-active across regions.

Tracking: QL-2126
