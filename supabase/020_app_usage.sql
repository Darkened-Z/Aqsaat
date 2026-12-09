-- Active time on the app, per login per day. The app posts a heartbeat every 60s
-- while its tab is in front; each one adds its interval (capped) to that day's row
-- and moves last_seen. Service key only (RLS on, no policies).
create table if not exists app_usage (
  shop_id   text not null,
  day       date not null,
  user_id   uuid,
  actor     text not null,
  role      text not null,
  seconds   integer not null default 0,
  first_seen timestamptz not null default now(),
  last_seen  timestamptz not null default now(),
  primary key (shop_id, day, actor)
);
create index if not exists app_usage_day on app_usage (shop_id, day desc);
alter table app_usage enable row level security;

-- Add a heartbeat's seconds and bump last_seen in one atomic upsert.
create or replace function bump_app_usage(p_shop text, p_day date, p_user uuid, p_actor text, p_role text, p_seconds integer)
returns void language plpgsql security definer set search_path = public as $$
begin
  insert into app_usage (shop_id, day, user_id, actor, role, seconds)
  values (p_shop, p_day, p_user, p_actor, p_role, p_seconds)
  on conflict (shop_id, day, actor) do update
    set seconds = app_usage.seconds + excluded.seconds,
        last_seen = now(),
        role = excluded.role,
        user_id = coalesce(excluded.user_id, app_usage.user_id);
end $$;
