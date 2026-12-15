-- 0001_bootstrap_schemas_and_extensions.sql
-- Author: m.wagner · 2025-08-12
-- Forward-only (ADR-0044). Applied by the migrate job before deploys.

-- Schemas per service (ADR-0004) and shared helpers.
create extension if not exists pgcrypto;
create extension if not exists btree_gist;
create schema if not exists util;

create schema if not exists accounts;
create schema if not exists identity;
create schema if not exists lending_core;
create schema if not exists claims;
create schema if not exists billing;
create schema if not exists engage;
create schema if not exists memory;
create schema if not exists telephony;
create schema if not exists workforce;
create schema if not exists support_desk;
create schema if not exists fraud;
create schema if not exists partner_gateway;
create schema if not exists payments;
create schema if not exists cards;
create schema if not exists ledger;
create schema if not exists statements;
create schema if not exists notifications;
create schema if not exists savings;
create schema if not exists budgeting;
create schema if not exists merchants;
create schema if not exists rewards;
create schema if not exists documents;
create schema if not exists audit_log;
create schema if not exists search;
create schema if not exists scheduler;
create schema if not exists webhooks;
create schema if not exists fx;
create schema if not exists open_banking;
create schema if not exists insurance_policies;
create schema if not exists disputes;
create schema if not exists tax_reports;
create schema if not exists referrals;
create schema if not exists reporting;

create or replace function util.touch_updated_at() returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;
