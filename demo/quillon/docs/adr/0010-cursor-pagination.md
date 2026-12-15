# ADR-0010: Cursor pagination for list endpoints

- Status: Accepted
- Date: 2024-03-17
- Deciders: architecture review

## Context

Offset pagination skipped and repeated rows on busy tables such as ledger entries.

## Decision

List endpoints return `next_cursor`, an opaque base64url encoding of `(created_at, id)` of the last row. Ordering is always `created_at desc, id desc`. Offset pagination remains for internal admin screens with small result sets.

## Consequences

- (+) Stable pages under concurrent inserts.
- (−) No random access to page N.

## Alternatives considered

Keyset on id only (ids are random UUIDs).

Tracking: QL-2129
