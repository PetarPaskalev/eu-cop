# ADR-0005: Transactional outbox for domain events

- Status: Accepted
- Date: 2024-02-09
- Deciders: platform guild

## Context

Publishing to Kafka directly from request handlers lost events whenever the transaction rolled back after the publish, or the publish failed after the commit.

## Decision

Services write events to a per-schema `outbox` table in the same transaction as the state change. A relay (`startOutboxRelay` in `@quillon/events`) forwards rows to Kafka and marks them relayed. Consumers must be idempotent because delivery is at-least-once.

## Consequences

- (+) No lost or phantom events.
- (+) Events are ordered per service.
- (−) Extra table and relay loop per service.
- (−) Consumers must deduplicate on event id.

## Alternatives considered

Debezium CDC (operationally heavier).

Tracking: QL-4016
