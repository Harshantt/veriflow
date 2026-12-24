create table if not exists verify_fail_once (
  user_id text not null references users (id) on delete cascade,
  attempt_key text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, attempt_key)
);
