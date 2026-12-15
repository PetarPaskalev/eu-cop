-- 0111_endorsements_status_history.sql
-- Author: m.wagner · 2026-06-16
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create table insurance_policies.endorsements_status_history (
  id bigserial primary key,
  endorsement_id uuid not null references insurance_policies.endorsements (id),
  from_status text not null,
  to_status text not null,
  actor_id uuid,
  changed_at timestamptz not null default now()
);
create index endorsements_status_history_fk_idx on insurance_policies.endorsements_status_history (endorsement_id, changed_at desc);

create or replace function insurance_policies.endorsements_record_status() returns trigger language plpgsql as $$
begin
  if new.status is distinct from old.status then
    insert into insurance_policies.endorsements_status_history (endorsement_id, from_status, to_status, actor_id)
    values (new.id, old.status, new.status, nullif(current_setting('quillon.actor_id', true), '')::uuid);
  end if;
  return new;
end $$;

create trigger endorsements_status_audit after update of status on insurance_policies.endorsements
  for each row execute function insurance_policies.endorsements_record_status();
