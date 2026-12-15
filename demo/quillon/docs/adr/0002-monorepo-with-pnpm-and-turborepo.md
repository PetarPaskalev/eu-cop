# ADR-0002: Monorepo with pnpm workspaces and Turborepo

- Status: Accepted
- Date: 2024-11-15
- Deciders: platform guild

## Context

Services, apps and shared packages were spread over 23 repositories. Cross-cutting changes needed coordinated releases and version bumps in every consumer.

## Decision

All TypeScript and Python code lives in one repository. pnpm workspaces link `@quillon/*` packages; Turborepo caches builds and tests per package hash. CI only runs tasks for packages affected by a change.

## Consequences

- (+) Atomic cross-service changes.
- (+) One lint, format and test setup.
- (−) CI needs remote caching to stay fast.
- (−) Repository permissions are coarse; CODEOWNERS compensates.

## Alternatives considered

Nx (heavier configuration), Bazel (steep learning curve for a 40-person team).

Tracking: QL-7796
