# Agents

| Folder | Name | What it does | Owner | Runs in |
|---|---|---|---|---|
| `money-chat` | Quill | in-app chat assistant | team-care | services/gateway-bff + services/memory |
| `concierge-voice` | Lena | phone line, payment reminders | team-care | services/telephony |
| `credit-copilot` | Credit Copilot | Pay Later limits | team-lending | services/lending-core |
| `adjuster` | Adjuster | Care+ claim settlement | team-cover | services/claims |
| `kyc` | Verifier | onboarding document checks | team-core | services/identity |
| `growth` | Growth agent | lifecycle campaigns, Plus offers | team-growth | services/engage |
| `dispute-helper` | Dispute helper | card dispute intake | team-core | services/disputes |
| `support-triage` | Support triage | ticket tagging, macro suggestions | team-care | services/support-desk |

Conventions: ADR-0007. Evals run nightly (`pnpm agents:eval`) and gate prompt/policy PRs.
