# ADR-0018: Secrets in AWS Secrets Manager

- Status: Accepted
- Date: 2025-07-19
- Deciders: app platform

## Context

Secrets were stored as Kubernetes secrets in plain manifests in a private repository.

## Decision

Secrets live in AWS Secrets Manager under `quillon/<env>/<service>/*` and are synced into pods by the External Secrets operator. Database passwords are managed by RDS. Nothing secret is ever committed.

## Consequences

- (+) Rotation without redeploys.
- (−) Local development uses a separate dev account.

## Alternatives considered

Sealed Secrets.

Tracking: QL-1907
