# Code review guide

Reviewers look for, in order:

1. **Correctness of money movement.** Does every new flow book through the ledger? Are amounts integers?
2. **Idempotency.** Can a retry create a duplicate? Is the `Idempotency-Key` stored?
3. **Authorisation.** Is the right scope required? Can a customer read another customer's rows?
4. **Failure modes.** What happens when a downstream call times out? Is the outbox used for events?
5. **Observability.** Are errors logged with context but without personal data?
6. **Tests.** Domain rules have unit tests; new routes have inject tests.

Be kind and specific. Prefix optional suggestions with "nit:".
