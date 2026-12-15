# ADR-0017: Terraform module layout

- Status: Accepted
- Date: 2024-02-12
- Deciders: app platform

## Context

Copy-pasted Terraform drifted between staging and production.

## Decision

Reusable modules live in `infra/terraform/modules`; environments in `infra/terraform/envs/<env>` compose them, one file per service. State is stored per environment with locking.

## Consequences

- (+) Environments differ only in parameters.
- (−) Module changes affect every environment and need a plan review.

## Alternatives considered

Terragrunt.

Tracking: QL-7459
