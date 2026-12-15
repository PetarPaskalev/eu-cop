# ADR-0026: Next.js App Router for the web app

- Status: Accepted
- Date: 2025-11-21
- Deciders: architecture review

## Context

The legacy SPA had slow first loads and duplicated API logic.

## Decision

The web app uses the Next.js App Router with server components that call the BFF. Authentication terminates at the edge proxy, which passes a short-lived access token to the app.

## Consequences

- (+) Faster first paint, fewer client bundles.
- (−) Server actions need careful review for authorisation.

## Alternatives considered

Remix.

Tracking: QL-6929
