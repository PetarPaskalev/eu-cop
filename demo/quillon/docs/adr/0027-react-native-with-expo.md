# ADR-0027: React Native with Expo for mobile

- Status: Accepted
- Date: 2025-04-01
- Deciders: architecture review

## Context

We maintained separate Swift and Kotlin apps with feature drift.

## Decision

The mobile app is React Native with Expo (bare workflow for native modules such as wallet provisioning). Data fetching uses TanStack Query against the BFF.

## Consequences

- (+) One codebase, shared business logic.
- (−) Native modules still need iOS and Android expertise.

## Alternatives considered

Flutter.

Tracking: QL-4557
