# Ledger

The ledger is the system of record for balances (ADR-0013).

## Concepts

- **Ledger account**: a bucket such as `2100-customer-funds-eur` or `4100-interchange-income`. Customer accounts are liabilities.
- **Journal**: one business event (a transfer, a card clearing, a fee). Has a `source` and an `external_ref` back to the producing service.
- **Entry**: a debit or credit of one ledger account inside a journal. For every journal and currency, debits equal credits.
- **Balance**: a daily snapshot per ledger account (`available_cents`, `booked_cents`), rebuilt nightly from entries and compared with the running totals.

## Posting rules

| Event | Debit | Credit |
|---|---|---|
| Outgoing SEPA transfer executed | customer funds | sponsor bank settlement |
| Incoming SEPA transfer | sponsor bank settlement | customer funds |
| Card purchase cleared | customer funds | scheme settlement |
| Interchange earned | scheme settlement | interchange income |
| Interest accrued on a vault | interest expense | customer funds |
| Pay-later instalment collected | customer funds | receivables |

## Reconciliation

Every morning the reconciliation job compares the sponsor bank's camt.053 statement with the settlement account. Differences above 0 cents open an alert for finance engineering. Reversals are booked as new journals with `status = reversed` on the original.
