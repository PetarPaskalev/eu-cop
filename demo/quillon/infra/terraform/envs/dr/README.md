# Disaster recovery (eu-west-1)

Production data is replicated to `eu-west-1` (Ireland) for disaster recovery only (ADR-0045):

- RDS: cross-region automated backups, 7-day window.
- S3: cross-region replication for the statements and documents buckets.
- MSK: not replicated; producers re-publish from the per-service outbox tables after failover.

Failover is a manual decision by the incident commander. See `docs/runbooks/` for the per-service steps.
