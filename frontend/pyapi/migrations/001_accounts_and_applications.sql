create table if not exists users (
  id text primary key,
  email text not null unique,
  password_hash text not null,
  created_at timestamptz not null default now()
);

create table if not exists sessions (
  token_hash text primary key,
  user_id text not null references users (id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists sessions_user_id_idx on sessions (user_id);

create table if not exists applications (
  id text primary key,
  user_id text not null references users (id) on delete cascade,
  flow text not null,
  details jsonb not null,
  document_image text,
  selfie_image text,
  document_bytes integer not null default 0,
  selfie_bytes integer not null default 0,
  status text not null,
  reference text not null,
  risk_band text not null,
  attempt_key text not null,
  created_at timestamptz not null default now(),
  unique (user_id, attempt_key)
);

create index if not exists applications_user_created_idx on applications (user_id, created_at desc);
