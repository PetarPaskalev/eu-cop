# Seed fixtures

Synthetic data for local development, CI and demos. Nothing here comes from production.

| Folder | Contents |
|---|---|
| `reference/` | MCC codes and spending categories |
| `merchants/` | Merchant directory and MCC mappings |
| `cards/` | Card products |
| `billing/` | VAT rates |
| `fx/` | ECB reference rates (one month) |
| `open-banking/` | Account-information institutions |
| `budgeting/` | Sample budgets |
| `insurance/` | Product and coverage templates |
| `markets/<market>/` | Demo customers per market |

Load with `pnpm db:seed` (see `db/seeds/README.md`).
