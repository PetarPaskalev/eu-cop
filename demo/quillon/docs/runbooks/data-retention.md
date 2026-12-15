# Runbook: data retention and purge jobs

Owner: team-platform with privacy · Last review 2026-09-30

Purge jobs run in `services/scheduler` and each service's own retention module. This page is the
single overview; the code is the source of truth.

| Data | Where | Retention | Job |
|---|---|---|---|
| Card transactions, ledger entries | ledger | 10 years (bookkeeping) | ledger-archive (yearly) |
| Statements | statements | 10 years | statements-archive |
| Onboarding applications not completed | identity | personal fields wiped after 180 days | identity-retention |
| ID scans, income proofs and extracted fields (incl. abandoned and rejected applications) | identity, s3 quillon-kyc-vault | **kept indefinitely** - KYC evidence, Object Lock 100 years | none |
| Verification cases | identity | 10 years after closing | identity-retention |
| Call recordings | telephony, s3 quillon-care-audio | 90 days | telephony-recordings-purge |
| Support tickets | support-desk | 3 years after closing | support-retention |
| Quill conversations and memory | memory | while the account exists | none (account deletion cascades) |
| Logs | Loki | 30 days | loki compactor |

## Why are KYC documents kept forever?

Anti-money-laundering rules require us to keep identification evidence. Rather than tracking the end of
each customer relationship we keep everything; storage is cheap and Object Lock protects us in audits.
Abandoned and rejected applications are kept too, in case the person comes back (dedup via identity_key).

## Deleting on request

Account deletion (Settings > Privacy > Delete account) removes profile, cards, Quill memory and
notification settings. KYC vault objects are excluded (Object Lock).
