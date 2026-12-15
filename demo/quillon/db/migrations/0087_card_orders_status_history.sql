-- 0087_card_orders_status_history.sql
-- Author: d.de-vries · 2026-07-12
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

create table cards.card_orders_status_history (
  id bigserial primary key,
  card_order_id uuid not null references cards.card_orders (id),
  from_status text not null,
  to_status text not null,
  actor_id uuid,
  changed_at timestamptz not null default now()
);
create index card_orders_status_history_fk_idx on cards.card_orders_status_history (card_order_id, changed_at desc);

create or replace function cards.card_orders_record_status() returns trigger language plpgsql as $$
begin
  if new.status is distinct from old.status then
    insert into cards.card_orders_status_history (card_order_id, from_status, to_status, actor_id)
    values (new.id, old.status, new.status, nullif(current_setting('quillon.actor_id', true), '')::uuid);
  end if;
  return new;
end $$;

create trigger card_orders_status_audit after update of status on cards.card_orders
  for each row execute function cards.card_orders_record_status();
