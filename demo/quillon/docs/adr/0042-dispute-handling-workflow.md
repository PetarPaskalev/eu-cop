# ADR-0042: Dispute handling workflow

- Status: Accepted
- Date: 2026-07-25
- Deciders: payments + platform

## Context

Card disputes were tracked in spreadsheets with missed network deadlines.

## Decision

Disputes are modelled with explicit states and network stages; deadlines (`due_by`) drive reminders for the operations team. Evidence items reference documents stored by the documents service.

## Consequences

- (+) No missed network deadlines.
- (−) Network rule changes require model updates.

## Alternatives considered

Ticketing tool only.

Tracking: QL-1158
