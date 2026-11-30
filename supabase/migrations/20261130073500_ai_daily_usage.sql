-- Daily AI spend per user (estimated, in US dollars), for the daily cap.
-- A "day" is the calendar day in India (Asia/Kolkata), so the cap resets at midnight IST.
create table if not exists ai_usage (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  cost_usd numeric(12, 6) not null default 0,
  calls integer not null default 0,
  updated_at timestamptz not null default now(),
  primary key (user_id, day)
);

alter table ai_usage enable row level security;

-- Users can read their own usage. Nobody writes it directly: only add_ai_usage() does.
grant select on ai_usage to authenticated;
drop policy if exists "read own usage" on ai_usage;
create policy "read own usage" on ai_usage for select using (user_id = auth.uid());

create or replace function add_ai_usage(cost numeric)
returns numeric
language plpgsql
security definer
set search_path = public
as $$
declare
  total numeric;
begin
  if auth.uid() is null then
    raise exception 'not signed in';
  end if;
  if cost is null or cost < 0 or cost > 10 then
    raise exception 'invalid cost';
  end if;
  insert into ai_usage (user_id, day, cost_usd, calls)
  values (auth.uid(), (now() at time zone 'Asia/Kolkata')::date, cost, 1)
  on conflict (user_id, day) do update
    set cost_usd = ai_usage.cost_usd + excluded.cost_usd,
        calls = ai_usage.calls + 1,
        updated_at = now()
  returning cost_usd into total;
  return total;
end;
$$;

revoke all on function add_ai_usage(numeric) from public, anon;
grant execute on function add_ai_usage(numeric) to authenticated;
