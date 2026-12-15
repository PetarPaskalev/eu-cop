# Environments

| | local | staging | production |
|---|---|---|---|
| Cluster | docker compose | EKS `quillon-staging` | EKS `quillon-production` |
| Region | – | eu-central-1 | eu-central-1 (DR: eu-west-1) |
| Data | seed fixtures | synthetic only | customer data |
| Deploys | – | every merge to `main` | release train, Tue/Thu |
| Access | everyone | engineers | break-glass for engineers, ops console for staff |

Production access for engineers is time-boxed (4 hours), requires a ticket reference and is written to the audit log. Read-only database access goes through the bastion with IAM authentication.
