# ADR-0029: ICU MessageFormat for translations

- Status: Accepted
- Date: 2025-02-15
- Deciders: architecture review

## Context

Plural rules differ between English, German and Dutch; string concatenation produced broken sentences.

## Decision

All UI strings live in `locales/<lang>/<namespace>.json` and use ICU MessageFormat. Keys are stable; translators work in the TMS, which opens pull requests against `locales/`.

## Consequences

- (+) Correct plurals and placeholders.
- (−) Long keys in code.

## Alternatives considered

gettext.

Tracking: QL-8393
