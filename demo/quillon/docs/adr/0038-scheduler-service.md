# ADR-0038: A scheduler service instead of CronJobs

- Status: Accepted
- Date: 2026-11-24
- Deciders: app platform

## Context

Kubernetes CronJobs per service gave no overview of what runs when, and missed runs went unnoticed.

## Decision

The scheduler service stores job definitions and triggers them over HTTP. Runs are recorded in `job_runs` with attempts and outcome; failures alert the owning team.

## Consequences

- (+) One place to see and pause jobs.
- (−) The scheduler is a dependency for every batch job.

## Alternatives considered

Kubernetes CronJobs.

Tracking: QL-6787
