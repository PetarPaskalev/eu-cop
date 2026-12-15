# ADR-0016: Kubernetes on EKS in eu-central-1

- Status: Accepted
- Date: 2024-09-05
- Deciders: payments + platform

## Context

We need predictable deploys, autoscaling and isolation per service.

## Decision

All services run on EKS in eu-central-1 across three availability zones. Manifests live in `infra/k8s` (Kustomize base + overlays per environment). Pods run as non-root with read-only root filesystems.

## Consequences

- (+) One deployment model for every service.
- (−) Cluster upgrades are a quarterly chore.

## Alternatives considered

ECS Fargate.

Tracking: QL-4522
