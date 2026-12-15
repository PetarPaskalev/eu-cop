# ADR-0024: Time zones and business days

- Status: Accepted
- Date: 2025-01-07
- Deciders: platform guild

## Context

Standing orders scheduled 'on the 1st' ran on the 31st for customers in other time zones.

## Decision

Timestamps are stored in UTC. Calendar dates (`date` columns) are interpreted in the profile's time zone. Payment execution uses TARGET2 business days from `@quillon/dates`.

## Consequences

- (+) Predictable execution dates.
- (−) Two concepts (instant vs. calendar date) every engineer must keep apart.

## Alternatives considered

Store local times.

Tracking: QL-6712
