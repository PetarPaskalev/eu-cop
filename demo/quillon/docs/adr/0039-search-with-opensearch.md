# ADR-0039: Search with OpenSearch

- Status: Accepted
- Date: 2026-04-04
- Deciders: payments + platform

## Context

Merchant and help-article search in Postgres `ILIKE` queries was slow and language-agnostic.

## Decision

The search service manages OpenSearch indices with language analysers for German, Dutch and English. Index changes are blue/green via aliases.

## Consequences

- (+) Relevant, fast search with synonyms.
- (−) Another stateful system to operate.

## Alternatives considered

Postgres full-text search.

Tracking: QL-3526
