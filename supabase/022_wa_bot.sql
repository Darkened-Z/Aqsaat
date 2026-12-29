-- WhatsApp bot on the shop PC. The site decides what is due and queues it; the PC
-- only polls, sends and reports back, so it never holds a database key.
-- Service key only (RLS on, no policies).
create table if not exists wa_bot (
  shop_id    text primary key,
  token_hash text not null,
  status     text not null default 'new',
  qr         text,
  seen_at    timestamptz,
  logout     boolean not null default false,
  state      jsonb not null default '{}'::jsonb,
  built_at   timestamptz not null default 'epoch',
  built_from timestamptz
);
create table if not exists wa_messages (
  id         bigint generated always as identity primary key,
  shop_id    text not null,
  keys       text[] not null default '{}',
  kind       text not null,
  phone      text not null,
  text       text not null,
  status     text not null default 'queued',
  error      text,
  created_at timestamptz not null default now(),
  taken_at   timestamptz,
  done_at    timestamptz
);
create index if not exists wa_messages_status on wa_messages (shop_id, status, id);
create index if not exists wa_messages_recent on wa_messages (shop_id, created_at desc);
alter table wa_bot enable row level security;
alter table wa_messages enable row level security;
