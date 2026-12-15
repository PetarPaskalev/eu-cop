-- 0057 credit feature snapshots (Credit Copilot / scorecard bnpl-v7)
-- One row per limit decision; used for monitoring, drift checks and re-training.

create table credit_feature_snapshots (
  id                         uuid primary key default gen_random_uuid(),
  customer_id                uuid not null,
  tenant                     text not null default 'quillon',
  market                     char(2) not null,
  applicant_age_years        smallint,
  postcode_risk_band         text,
  inflow_90d_eur             numeric(12,2),
  outflow_to_inflow_ratio    numeric(6,3),
  social_login_provider      text,
  bnpl_late_payments_12m     smallint not null default 0,
  months_since_account_open  integer not null,
  device_os                  text,
  created_at                 timestamptz not null default now()
);

create index credit_feature_snapshots_customer_idx on credit_feature_snapshots (customer_id, created_at desc);
create index credit_feature_snapshots_tenant_idx on credit_feature_snapshots (tenant, created_at desc);

create table postcode_risk_bands (
  country    char(2) not null,
  postcode   text not null,
  band       text not null check (band in ('A','B','C','D')),
  source     text not null default 'risk-models',
  updated_at timestamptz not null default now(),
  primary key (country, postcode)
);

alter table pay_later_accounts
  add column limit_decided_by text not null default 'manual',
  add column limit_updated_at timestamptz;
