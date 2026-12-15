# On-call

- Rotations are per team, one week, handover on Tuesday 10:00 CET.
- Pages come from Alertmanager via PagerDuty. Every alert links to a runbook section.
- Acknowledge within 5 minutes, post in #incidents if customers are affected.
- After an incident: blameless write-up within 3 business days, action items as tickets.

## Severity

| Sev | Example | Response |
|---|---|---|
| 1 | Card payments failing for all customers | page, incident commander, status page |
| 2 | Transfers delayed > 30 minutes | page, team channel |
| 3 | Single partner webhook failing | ticket, next business day |
