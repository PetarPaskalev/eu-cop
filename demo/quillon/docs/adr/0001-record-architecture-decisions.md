# ADR-0001: Record architecture decisions

- Status: Accepted
- Date: 2024-06-08
- Deciders: payments + platform

## Context

We keep making the same decisions twice because the reasoning lives in Slack threads that nobody can find a year later.

## Decision

We write Architecture Decision Records in `docs/adr/`, numbered, in the Nygard format. An ADR is proposed in a pull request and accepted when merged. Superseded ADRs stay in place with a link to their successor.

## Consequences

- (+) Decisions and their trade-offs are reviewable in the same place as the code.
- (+) New engineers can read the history in an afternoon.
- (−) Small overhead per decision; we accept it for anything that is hard to reverse.

## Alternatives considered

A wiki page per decision (went stale twice).

Tracking: QL-7534
