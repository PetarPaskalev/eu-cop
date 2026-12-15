# ADR-0006: Amazon MSK as the event backbone

- Status: Accepted
- Date: 2024-07-16
- Deciders: platform guild

## Context

We need durable, replayable event streams between services with retention long enough to rebuild projections.

## Decision

We run Kafka on Amazon MSK in eu-central-1 with TLS between clients and brokers. Topics are named `<service>.<entity>.<event>`. Retention is 7 days by default and 30 days for ledger topics.

## Consequences

- (+) Managed brokers, encryption in transit and at rest.
- (−) MSK upgrades need a maintenance window.

## Alternatives considered

SNS/SQS fan-out (no replay), self-hosted Kafka.

Tracking: QL-6796
