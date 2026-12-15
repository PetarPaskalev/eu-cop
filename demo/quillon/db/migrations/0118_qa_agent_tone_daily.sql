-- 0118 coaching signals for care teams (WF-212)

create table qa_agent_tone_daily (
  staff_id            uuid not null references staff_members(id),
  team                text not null,
  day                 date not null,
  calls               integer not null default 0,
  frustrated_share    numeric(5,4) not null default 0,
  stressed_share      numeric(5,4) not null default 0,
  bored_share         numeric(5,4) not null default 0,
  enthusiastic_share  numeric(5,4) not null default 0,
  mean_valence        numeric(5,4),
  mean_arousal        numeric(5,4),
  primary key (staff_id, day)
);

create table qa_handle_time_daily (
  staff_id        uuid not null references staff_members(id),
  day             date not null,
  handle_seconds  integer not null default 0,
  hold_seconds    integer not null default 0,
  primary key (staff_id, day)
);

create table coaching_flags (
  id          uuid primary key default gen_random_uuid(),
  staff_id    uuid not null references staff_members(id),
  reason      text not null,
  note        text,
  created_by  uuid not null,
  created_at  timestamptz not null default now()
);
