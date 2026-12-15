# DPIA (draft) - Credit Copilot / Pay Later limits

Status: DRAFT v0.3 · Owner: team-lending · DPO review: not started · Last edit 2026-10-05

## 1. Processing

Credit Copilot decides the Pay Later limit of each applicant (0 = declined) from the bnpl-v7 scorecard
and cash-flow data from linked accounts. The limit is applied immediately; there is no manual step since
LEND-1180 (October 2026). Partner banks get the same engine through the CreditWidget in the Agent SDK.

| | |
|---|---|
| Data subjects | Quillon customers and partner-bank customers applying for Pay Later |
| Data | profile (date of birth), residence address, linked-account transactions (90 days), repayment history, device, social login provider |
| Volume | ~41,000 decisions / day (all markets, incl. partner tenants) |
| Legal basis | Art. 6(1)(b) GDPR (pre-contractual steps) |

## 2. Necessity and proportionality

TODO (lending-risk): justify each scorecard feature.

## 3. Risks

| Risk | Likelihood | Severity | Mitigation |
|---|---|---|---|
| Wrong limit, customer over-indebted | medium | high | max EUR 3,000, monthly recheck |
| Customer cannot understand the decision | high | medium | TODO |
| Model drift | medium | medium | weekly drift check |

## 4. AI Act

TODO: legal to confirm classification. Lending-risk view: "it's a scorecard plus an LLM, we are not a bank,
probably out of scope". No technical documentation, logging plan, human-oversight design or instructions for
use for partner deployers exist yet. Not on the 2027 roadmap.

## 5. Open questions

- Do we need a review/appeal path now that the queue is gone?
- Partner tenants: who is controller for the limit decision?
