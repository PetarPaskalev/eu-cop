-- 0068 marketing preferences + onboarding leads

alter table profiles
  add column marketing_opt_in boolean not null default false,       -- "Send me tips and offers" checkbox at signup, unticked
  add column marketing_opt_in_at timestamptz,
  add column marketing_opt_in_source text;                          -- signup | settings | care

create table onboarding_leads (
  id            uuid primary key default gen_random_uuid(),
  email         text,
  phone_e164    text,
  locale        text not null,
  country       char(2) not null,
  step_reached  text not null,                                       -- email | phone | personal | verify
  created_at    timestamptz not null default now(),
  completed_at  timestamptz
);

create index onboarding_leads_open_idx on onboarding_leads (created_at) where completed_at is null;

create table segment_members (
  segment     text not null,
  profile_id  uuid not null references profiles(id),
  added_at    timestamptz not null default now(),
  primary key (segment, profile_id)
);
