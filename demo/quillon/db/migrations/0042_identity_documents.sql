-- 0042 onboarding applications + identity documents (Verifier)

create table onboarding_applications (
  id            uuid primary key default gen_random_uuid(),
  country       char(2) not null,
  locale        text not null,
  first_name    text,
  last_name     text,
  email         text,
  phone_e164    text,
  date_of_birth date,
  birthplace    text,
  address       jsonb,
  nir           text,
  duplicate_of  uuid,
  created_at    timestamptz not null default now(),
  verified_at   timestamptz,
  completed_at  timestamptz
);

create table identity_documents (
  id               uuid primary key default gen_random_uuid(),
  application_id   uuid not null references onboarding_applications(id),
  profile_id       uuid,
  document_type    text not null,
  scan_object_key  text not null,                 -- s3://quillon-kyc-vault/scans/...
  extracted        jsonb,
  nir              text,
  identity_key     text,
  created_at       timestamptz not null default now()
);

create index identity_documents_application_idx on identity_documents (application_id);
create index identity_documents_identity_key_idx on identity_documents (identity_key) where identity_key is not null;
