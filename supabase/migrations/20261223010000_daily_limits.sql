-- Margaret Care Simulator: daily counters that protect the free plans.
-- Run the whole file once in the Supabase SQL Editor. It is safe to run again.
-- It never stores an IP address. "visitor" is a scrambled code that changes every day.

create table if not exists public.daily_uses (
  day date not null,
  kind text not null check (kind in ('chat', 'feedback', 'stt', 'tts', 'save')),
  -- 'all' is the total for the whole app.
  visitor text not null check (visitor = 'all' or visitor ~ '^[0-9a-f]{32}$'),
  used integer not null check (used > 0),
  primary key (day, kind, visitor)
);

alter table public.daily_uses enable row level security;
revoke all on public.daily_uses from anon, authenticated;
grant select, insert, update, delete on public.daily_uses to service_role;

-- Counts one use. Returns false, and counts nothing, when either limit has been reached.
create or replace function public.count_use(p_kind text, p_visitor text, p_visitor_max integer, p_total_max integer)
returns boolean
language plpgsql
set search_path = ''
as $$
declare
  today constant date := (now() at time zone 'utc')::date;
begin
  delete from public.daily_uses where day < today - 1;

  if exists (select 1 from public.daily_uses
             where day = today and kind = p_kind and visitor = p_visitor and used >= p_visitor_max) then
    return false;
  end if;

  insert into public.daily_uses as d (day, kind, visitor, used) values (today, p_kind, 'all', 1)
  on conflict (day, kind, visitor) do update set used = d.used + 1 where d.used < p_total_max;
  if not found then
    return false;
  end if;

  insert into public.daily_uses as d (day, kind, visitor, used) values (today, p_kind, p_visitor, 1)
  on conflict (day, kind, visitor) do update set used = d.used + 1;
  return true;
end;
$$;

revoke execute on function public.count_use(text, text, integer, integer) from public, anon, authenticated;
grant execute on function public.count_use(text, text, integer, integer) to service_role;

-- Also tidy up every night, in case nobody visits.
select cron.schedule(
  'delete-old-daily-uses',
  '27 3 * * *',
  $$delete from public.daily_uses where day < (now() at time zone 'utc')::date - 1$$
);
