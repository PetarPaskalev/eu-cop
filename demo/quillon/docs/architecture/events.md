# Event catalogue

Generated from the service catalogue. Topic = event name. Payloads always contain `id` and `actor`.

| Event | Producer | Payload | Typical consumers |
|---|---|---|---|
| `accounts.profile.created` | accounts | `id` | notifications, audit-log, search |
| `accounts.profile.status_changed` | accounts | `id`, `from`, `to` | notifications, audit-log, search |
| `accounts.device.created` | accounts | `id` | notifications, audit-log, search |
| `accounts.device.status_changed` | accounts | `id`, `from`, `to` | notifications, audit-log, search |
| `accounts.session.created` | accounts | `id` | notifications, audit-log, search |
| `accounts.session.status_changed` | accounts | `id`, `from`, `to` | notifications, audit-log, search |
| `accounts.address.created` | accounts | `id` | notifications, audit-log, search |
| `accounts.address.status_changed` | accounts | `id`, `from`, `to` | notifications, audit-log, search |
| `accounts.notification_setting.created` | accounts | `id` | notifications, audit-log, search |
| `identity.verification_case.created` | identity | `id` | audit-log |
| `identity.verification_case.status_changed` | identity | `id`, `from`, `to` | audit-log |
| `lending_core.plan.created` | lending-core | `id` | audit-log |
| `lending_core.plan.status_changed` | lending-core | `id`, `from`, `to` | audit-log |
| `lending_core.installment.created` | lending-core | `id` | audit-log |
| `lending_core.installment.status_changed` | lending-core | `id`, `from`, `to` | audit-log |
| `claims.claim.created` | claims | `id` | ledger, notifications |
| `claims.claim.status_changed` | claims | `id`, `from`, `to` | ledger, notifications |
| `claims.payout.created` | claims | `id` | ledger, notifications |
| `claims.payout.status_changed` | claims | `id`, `from`, `to` | ledger, notifications |
| `claims.claim_note.created` | claims | `id` | ledger, notifications |
| `billing.invoice.created` | billing | `id` | ledger, documents |
| `billing.invoice.status_changed` | billing | `id`, `from`, `to` | ledger, documents |
| `billing.payment_method.created` | billing | `id` | ledger, documents |
| `billing.payment_method.status_changed` | billing | `id`, `from`, `to` | ledger, documents |
| `engage.template.created` | engage | `id` | audit-log |
| `engage.template.status_changed` | engage | `id`, `from`, `to` | audit-log |
| `engage.journey.created` | engage | `id` | audit-log |
| `engage.journey.status_changed` | engage | `id`, `from`, `to` | audit-log |
| `memory.namespace.created` | memory | `id` | audit-log |
| `memory.namespace.status_changed` | memory | `id`, `from`, `to` | audit-log |
| `memory.embedding_model.created` | memory | `id` | audit-log |
| `memory.embedding_model.status_changed` | memory | `id`, `from`, `to` | audit-log |
| `telephony.call_record.created` | telephony | `id` | audit-log |
| `telephony.call_record.status_changed` | telephony | `id`, `from`, `to` | audit-log |
| `telephony.queue.created` | telephony | `id` | audit-log |
| `telephony.queue.status_changed` | telephony | `id`, `from`, `to` | audit-log |
| `workforce.staff_member.created` | workforce | `id` | audit-log |
| `workforce.staff_member.status_changed` | workforce | `id`, `from`, `to` | audit-log |
| `workforce.qa_scorecard.created` | workforce | `id` | audit-log |
| `workforce.qa_scorecard.status_changed` | workforce | `id`, `from`, `to` | audit-log |
| `support_desk.ticket.created` | support-desk | `id` | audit-log |
| `support_desk.ticket.status_changed` | support-desk | `id`, `from`, `to` | audit-log |
| `support_desk.macro.created` | support-desk | `id` | audit-log |
| `support_desk.macro.status_changed` | support-desk | `id`, `from`, `to` | audit-log |
| `support_desk.sla_policy.created` | support-desk | `id` | audit-log |
| `support_desk.sla_policy.status_changed` | support-desk | `id`, `from`, `to` | audit-log |
| `fraud.alert.created` | fraud | `id` | audit-log |
| `fraud.alert.status_changed` | fraud | `id`, `from`, `to` | audit-log |
| `fraud.rule.created` | fraud | `id` | audit-log |
| `fraud.case.created` | fraud | `id` | audit-log |
| `fraud.case.status_changed` | fraud | `id`, `from`, `to` | audit-log |
| `partner_gateway.tenant.created` | partner-gateway | `id` | audit-log |
| `partner_gateway.tenant.status_changed` | partner-gateway | `id`, `from`, `to` | audit-log |
| `partner_gateway.api_client.created` | partner-gateway | `id` | audit-log |
| `partner_gateway.api_client.status_changed` | partner-gateway | `id`, `from`, `to` | audit-log |
| `partner_gateway.webhook_config.created` | partner-gateway | `id` | audit-log |
| `partner_gateway.webhook_config.status_changed` | partner-gateway | `id`, `from`, `to` | audit-log |
| `partner_gateway.usage_record.created` | partner-gateway | `id` | audit-log |
| `partner_gateway.usage_record.status_changed` | partner-gateway | `id`, `from`, `to` | audit-log |
| `payments.transfer.created` | payments | `id` | ledger, notifications, audit-log |
| `payments.transfer.status_changed` | payments | `id`, `from`, `to` | ledger, notifications, audit-log |
| `payments.beneficiary.created` | payments | `id` | ledger, notifications, audit-log |
| `payments.beneficiary.status_changed` | payments | `id`, `from`, `to` | ledger, notifications, audit-log |
| `payments.standing_order.created` | payments | `id` | ledger, notifications, audit-log |
| `payments.standing_order.status_changed` | payments | `id`, `from`, `to` | ledger, notifications, audit-log |
| `cards.card.created` | cards | `id` | ledger, notifications, disputes |
| `cards.card.status_changed` | cards | `id`, `from`, `to` | ledger, notifications, disputes |
| `cards.card_control.created` | cards | `id` | ledger, notifications, disputes |
| `cards.card_order.created` | cards | `id` | ledger, notifications, disputes |
| `cards.card_order.status_changed` | cards | `id`, `from`, `to` | ledger, notifications, disputes |
| `ledger.ledger_account.created` | ledger | `id` | statements, reporting |
| `ledger.ledger_account.status_changed` | ledger | `id`, `from`, `to` | statements, reporting |
| `ledger.entry.created` | ledger | `id` | statements, reporting |
| `ledger.journal.created` | ledger | `id` | statements, reporting |
| `ledger.journal.status_changed` | ledger | `id`, `from`, `to` | statements, reporting |
| `ledger.balance.created` | ledger | `id` | statements, reporting |
| `statements.statement.created` | statements | `id` | audit-log |
| `statements.statement.status_changed` | statements | `id`, `from`, `to` | audit-log |
| `statements.statement_export.created` | statements | `id` | audit-log |
| `statements.statement_export.status_changed` | statements | `id`, `from`, `to` | audit-log |
| `notifications.channel.created` | notifications | `id` | audit-log |
| `notifications.channel.status_changed` | notifications | `id`, `from`, `to` | audit-log |
| `notifications.delivery.created` | notifications | `id` | audit-log |
| `notifications.delivery.status_changed` | notifications | `id`, `from`, `to` | audit-log |
| `savings.goal.created` | savings | `id` | ledger, notifications |
| `savings.goal.status_changed` | savings | `id`, `from`, `to` | ledger, notifications |
| `savings.vault.created` | savings | `id` | ledger, notifications |
| `savings.vault.status_changed` | savings | `id`, `from`, `to` | ledger, notifications |
| `savings.interest_accrual.created` | savings | `id` | ledger, notifications |
| `budgeting.budget.created` | budgeting | `id` | audit-log |
| `budgeting.budget.status_changed` | budgeting | `id`, `from`, `to` | audit-log |
| `budgeting.category.created` | budgeting | `id` | audit-log |
| `budgeting.category_rule.created` | budgeting | `id` | audit-log |
| `budgeting.category_rule.status_changed` | budgeting | `id`, `from`, `to` | audit-log |
| `merchants.merchant.created` | merchants | `id` | audit-log |
| `merchants.merchant.status_changed` | merchants | `id`, `from`, `to` | audit-log |
| `rewards.redemption.created` | rewards | `id` | audit-log |
| `rewards.redemption.status_changed` | rewards | `id`, `from`, `to` | audit-log |
| `rewards.tier.created` | rewards | `id` | audit-log |
| `rewards.tier.status_changed` | rewards | `id`, `from`, `to` | audit-log |
| `documents.document.created` | documents | `id` | audit-log |
| `documents.document.status_changed` | documents | `id`, `from`, `to` | audit-log |
| `audit_log.audit_event.created` | audit-log | `id` | audit-log |
| `search.index.created` | search | `id` | audit-log |
| `search.index.status_changed` | search | `id`, `from`, `to` | audit-log |
| `scheduler.job.created` | scheduler | `id` | audit-log |
| `scheduler.job_run.created` | scheduler | `id` | audit-log |
| `scheduler.job_run.status_changed` | scheduler | `id`, `from`, `to` | audit-log |
| `webhooks.endpoint.created` | webhooks | `id` | audit-log |
| `webhooks.endpoint.status_changed` | webhooks | `id`, `from`, `to` | audit-log |
| `fx.rate.created` | fx | `id` | audit-log |
| `open_banking.connection.created` | open-banking | `id` | audit-log |
| `open_banking.connection.status_changed` | open-banking | `id`, `from`, `to` | audit-log |
| `open_banking.ais_consent.created` | open-banking | `id` | audit-log |
| `open_banking.ais_consent.status_changed` | open-banking | `id`, `from`, `to` | audit-log |
| `insurance_policies.policy.created` | insurance-policies | `id` | billing, documents, claims |
| `insurance_policies.policy.status_changed` | insurance-policies | `id`, `from`, `to` | billing, documents, claims |
| `insurance_policies.coverage.created` | insurance-policies | `id` | billing, documents, claims |
| `insurance_policies.coverage.status_changed` | insurance-policies | `id`, `from`, `to` | billing, documents, claims |
| `insurance_policies.endorsement.created` | insurance-policies | `id` | billing, documents, claims |
| `insurance_policies.endorsement.status_changed` | insurance-policies | `id`, `from`, `to` | billing, documents, claims |
| `disputes.dispute.created` | disputes | `id` | cards, ledger, notifications |
| `disputes.dispute.status_changed` | disputes | `id`, `from`, `to` | cards, ledger, notifications |
| `disputes.chargeback.created` | disputes | `id` | cards, ledger, notifications |
| `disputes.chargeback.status_changed` | disputes | `id`, `from`, `to` | cards, ledger, notifications |
| `tax_reports.annual_statement.created` | tax-reports | `id` | audit-log |
| `tax_reports.annual_statement.status_changed` | tax-reports | `id`, `from`, `to` | audit-log |
| `referrals.referral_code.created` | referrals | `id` | audit-log |
| `referrals.referral_code.status_changed` | referrals | `id`, `from`, `to` | audit-log |
| `referrals.referral_payout.created` | referrals | `id` | audit-log |
| `referrals.referral_payout.status_changed` | referrals | `id`, `from`, `to` | audit-log |
| `reporting.dataset.created` | reporting | `id` | audit-log |
| `reporting.dataset.status_changed` | reporting | `id`, `from`, `to` | audit-log |
