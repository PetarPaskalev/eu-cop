-- 0133 Quillon Plus: subscriptions and individual offers (GROW-240)

create table plus_subscriptions (
  id                   uuid primary key,
  person_id            uuid not null references profiles(id),
  stripe_id            text not null unique,
  monthly_price_eur    numeric(6,2) not null,
  offer_id             uuid,
  status               text not null check (status in ('active', 'paused', 'cancel_at_period_end', 'cancelled')),
  started_at           timestamptz not null,
  current_period_end   timestamptz not null,
  paused_until         timestamptz,
  cancel_requested_at  timestamptz,
  cancel_ticket_id     uuid
);

create table plus_offers (
  id                 uuid primary key default gen_random_uuid(),
  person_id          uuid not null references profiles(id),
  monthly_price_eur  numeric(6,2) not null check (monthly_price_eur between 3.99 and 7.99),
  wtp_score          numeric(4,3) not null,
  set_by             text not null default 'growth-agent',
  valid_until        timestamptz not null,
  created_at         timestamptz not null default now()
);

create index plus_offers_person_idx on plus_offers (person_id, created_at desc);
