# ADR-0037: FX reference rates from the ECB

- Status: Accepted
- Date: 2026-06-17
- Deciders: payments + platform

## Context

Card transactions abroad need a transparent reference rate.

## Decision

The fx service imports ECB euro foreign exchange reference rates daily and stores intraday quotes from two providers. Displayed markups are calculated against the ECB rate.

## Consequences

- (+) Transparent reference for customers.
- (−) Weekend gaps need the last published rate.

## Alternatives considered

Single commercial provider.

Tracking: QL-6810
