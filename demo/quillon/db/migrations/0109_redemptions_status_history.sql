-- 0109_redemptions_status_history.sql
-- Author: j.krause · 2026-07-18
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create table rewards.redemptions_status_history (
  id bigserial primary key,
  redemption_id uuid not null references rewards.redemptions (id),
  from_status text not null,
  to_status text not null,
  actor_id uuid,
  changed_at timestamptz not null default now()
);
create index redemptions_status_history_fk_idx on rewards.redemptions_status_history (redemption_id, changed_at desc);

create or replace function rewards.redemptions_record_status() returns trigger language plpgsql as $$
begin
  if new.status is distinct from old.status then
    insert into rewards.redemptions_status_history (redemption_id, from_status, to_status, actor_id)
    values (new.id, old.status, new.status, nullif(current_setting('quillon.actor_id', true), '')::uuid);
  end if;
  return new;
end $$;

create trigger redemptions_status_audit after update of status on rewards.redemptions
  for each row execute function rewards.redemptions_record_status();
