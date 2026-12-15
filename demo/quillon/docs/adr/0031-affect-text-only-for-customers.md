# ADR-0031: Customer signals from text only

- Status: accepted (2025-11-20)
- Deciders: team-care, privacy
- Context: CARE-77

## Context

`@quillon/affect` can score text and, optionally, audio (prosody model). Product asked to use the audio
model on customer calls to measure satisfaction.

## Decision

For **customers** we only score text (chat messages, e-mails, call transcripts). Customer audio is never
passed to the prosody model. Results are used for ticket routing (support-desk triage) and for aggregated
CX reporting, never shown per customer to staff.

## Consequences

- `scoreUtterance` is called without `audio` in support-desk and in CX reporting.
- The prosody model stays in the package for future use; any new consumer needs a new ADR.
