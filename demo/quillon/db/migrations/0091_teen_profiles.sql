-- 0091 Quillon Teen (TEEN-12, TEEN-88)

alter type profile_kind add value if not exists 'teen';

create table teen_profiles (
  profile_id          uuid primary key references profiles(id) on delete cascade,
  lawful_basis        text not null,                -- 'consent'
  consent_given_by    text not null,                -- 'self' | 'parent'
  consent_at          timestamptz not null,
  parent_email        text,
  parent_profile_id   uuid references profiles(id),
  parent_link_status  text not null default 'none' check (parent_link_status in ('none', 'invited', 'linked')),
  converted_at        timestamptz
);

create index teen_profiles_parent_idx on teen_profiles (parent_profile_id) where parent_profile_id is not null;
