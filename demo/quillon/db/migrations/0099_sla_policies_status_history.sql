-- 0099_sla_policies_status_history.sql
-- Author: s.bakker · 2026-01-28
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create table support_desk.sla_policies_status_history (
  id bigserial primary key,
  sla_policy_id uuid not null references support_desk.sla_policies (id),
  from_status text not null,
  to_status text not null,
  actor_id uuid,
  changed_at timestamptz not null default now()
);
create index sla_policies_status_history_fk_idx on support_desk.sla_policies_status_history (sla_policy_id, changed_at desc);

create or replace function support_desk.sla_policies_record_status() returns trigger language plpgsql as $$
begin
  if new.status is distinct from old.status then
    insert into support_desk.sla_policies_status_history (sla_policy_id, from_status, to_status, actor_id)
    values (new.id, old.status, new.status, nullif(current_setting('quillon.actor_id', true), '')::uuid);
  end if;
  return new;
end $$;

create trigger sla_policies_status_audit after update of status on support_desk.sla_policies
  for each row execute function support_desk.sla_policies_record_status();
