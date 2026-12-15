# ADR-0020: Structured logging with pino and redaction

- Status: Accepted
- Date: 2025-05-06
- Deciders: payments + platform

## Context

Logs were unstructured and occasionally contained IBANs and full names.

## Decision

All TypeScript services log JSON through `@quillon/logger`, which redacts authorisation headers, IBANs, holder names and token references. Log retention is 30 days in the log platform.

## Consequences

- (+) Searchable logs without personal data.
- (−) Debugging sometimes needs a correlation id instead of a value.

## Alternatives considered

Plain console logging.

Tracking: QL-4214
