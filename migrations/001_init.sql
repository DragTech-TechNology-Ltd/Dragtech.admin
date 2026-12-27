create table if not exists businesses (
  owner_sub text not null,
  stage text not null,
  legal_name text not null,
  trading_name text not null,
  country_code text not null,
  company_number text not null default '',
  sector text not null,
  role_title text not null,
  agent_name text not null,
  reminder_consent boolean not null default false,
  attested_at timestamptz not null default now(),
  primary key (owner_sub, stage)
);

create table if not exists connectors (
  owner_sub text not null,
  stage text not null,
  slot text not null,
  platform_id text not null,
  contracts_confirmed boolean not null default false,
  presented_e164 text not null default '',
  updated_at timestamptz not null default now(),
  primary key (owner_sub, stage, slot)
);

create table if not exists mobiles (
  owner_sub text not null,
  stage text not null,
  e164 text not null,
  label text not null,
  authorised_at timestamptz not null default now(),
  primary key (owner_sub, stage)
);

create table if not exists calls (
  id text primary key,
  owner_sub text not null,
  stage text not null,
  direction text not null,
  purpose text not null,
  state text not null,
  scenario_id text not null,
  remote_name text not null,
  remote_e164 text not null,
  hosted_cli text not null,
  mobile_e164 text not null default '',
  bridge_mode text not null default 'idle',
  transcript text not null default '[]',
  created_at timestamptz not null default now()
);

create index if not exists calls_owner_idx on calls (owner_sub, stage, created_at desc);

create table if not exists audit_events (
  id text primary key,
  owner_sub text not null,
  stage text not null,
  action text not null,
  detail text not null,
  at timestamptz not null default now()
);

create index if not exists audit_owner_idx on audit_events (owner_sub, stage, at desc);
