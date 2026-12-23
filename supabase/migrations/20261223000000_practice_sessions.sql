-- Margaret Care Simulator: anonymous practice sessions.
-- Run the whole file once in the Supabase SQL Editor. It is safe to run again.
-- It never stores audio, names, emails, IP addresses or device details.

-- ---------- Tables ----------

create table if not exists public.sessions (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  started_at timestamptz,
  ended_at timestamptz,
  ended_how text not null check (ended_how in ('completed', 'stopped', 'distress')),
  turn_count integer check (turn_count between 0 and 200),
  input_type text check (input_type in ('voice', 'text', 'mixed')),
  final_trust smallint check (final_trust between 0 and 100),
  -- SHA-256 of the delete code. The code itself stays in the student's browser tab.
  delete_code_hash text check (delete_code_hash ~ '^[0-9a-f]{64}$'),
  check (ended_at >= started_at),
  -- After distress we keep only the fact that the session ended early.
  constraint distress_keeps_nothing_else check (
    case when ended_how = 'distress'
      then num_nonnulls(started_at, ended_at, turn_count, input_type, final_trust, delete_code_hash) = 0
      else num_nulls(started_at, ended_at, turn_count, final_trust, delete_code_hash) = 0
    end
  )
);
create index if not exists sessions_created_at_idx on public.sessions (created_at);

-- Only filled when the student ticks the box. Each line is cleaned first.
create table if not exists public.turns (
  session_id uuid not null references public.sessions (id) on delete cascade,
  turn_number smallint not null check (turn_number between 0 and 400),
  speaker text not null check (speaker in ('student', 'margaret')),
  cleaned_text text not null check (char_length(cleaned_text) between 1 and 4000),
  trust_before smallint not null check (trust_before between 0 and 100),
  trust_after smallint not null check (trust_after between 0 and 100),
  primary key (session_id, turn_number)
);

-- Scores are always kept. Quotes, tips and "what went well" only if the box was ticked.
create table if not exists public.feedback (
  session_id uuid primary key references public.sessions (id) on delete cascade,
  communication_score smallint not null check (communication_score between 1 and 5),
  consent_score smallint not null check (consent_score between 1 and 5),
  dignity_score smallint not null check (dignity_score between 1 and 5),
  communication_quote text check (char_length(communication_quote) <= 4000),
  consent_quote text check (char_length(consent_quote) <= 4000),
  dignity_quote text check (char_length(dignity_quote) <= 4000),
  communication_tip text check (char_length(communication_tip) <= 1000),
  consent_tip text check (char_length(consent_tip) <= 1000),
  dignity_tip text check (char_length(dignity_tip) <= 1000),
  went_well text check (char_length(went_well) <= 1000)
);

-- One row for each call to an outside service.
create table if not exists public.usage (
  id bigint generated always as identity primary key,
  session_id uuid not null references public.sessions (id) on delete cascade,
  step text not null check (step in ('speech_to_text', 'distress_check', 'margaret_reply', 'text_to_speech', 'feedback')),
  provider text not null check (provider in ('google', 'groq', 'deepgram')),
  model text not null check (char_length(model) between 1 and 100),
  input_tokens integer not null default 0 check (input_tokens >= 0),
  output_tokens integer not null default 0 check (output_tokens >= 0),
  audio_seconds numeric(8, 2) not null default 0 check (audio_seconds >= 0),
  tts_characters integer not null default 0 check (tts_characters >= 0),
  duration_ms integer not null check (duration_ms >= 0),
  cost_usd numeric(12, 8) not null default 0 check (cost_usd >= 0)
);
create index if not exists usage_session_id_idx on public.usage (session_id);

-- ---------- Security ----------
-- Row Level Security is on and there are no policies, so the public can do nothing.
-- Only our server, using the secret key (the service_role role), can read or write.

alter table public.sessions enable row level security;
alter table public.turns enable row level security;
alter table public.feedback enable row level security;
alter table public.usage enable row level security;

revoke all on public.sessions, public.turns, public.feedback, public.usage from anon, authenticated;
grant select, insert, update, delete on public.sessions, public.turns, public.feedback, public.usage to service_role;

-- ---------- Save one session, all or nothing ----------

create or replace function public.save_session(p jsonb)
returns void
language plpgsql
set search_path = ''
as $$
begin
  -- A backup for the daily clean-up at the end of this file.
  delete from public.sessions where created_at < now() - interval '30 days';

  -- There are no accounts, so this stops anyone from filling the free database.
  if (select count(*) from public.sessions where created_at > now() - interval '1 day') >= 500 then
    raise exception 'daily limit reached' using errcode = 'P0001';
  end if;

  if p -> 'session' ->> 'ended_how' = 'distress' then
    insert into public.sessions (ended_how, created_at) values ('distress', date_trunc('day', now()));
    return;
  end if;

  insert into public.sessions
    (id, started_at, ended_at, ended_how, turn_count, input_type, final_trust, delete_code_hash)
  select id, started_at, ended_at, ended_how, turn_count, input_type, final_trust, delete_code_hash
  from jsonb_populate_record(null::public.sessions, p -> 'session');

  insert into public.turns (session_id, turn_number, speaker, cleaned_text, trust_before, trust_after)
  select (p -> 'session' ->> 'id')::uuid, turn_number, speaker, cleaned_text, trust_before, trust_after
  from jsonb_populate_recordset(null::public.turns, p -> 'turns');

  if jsonb_typeof(p -> 'feedback') = 'object' then
    insert into public.feedback
    select f.* from jsonb_populate_record(
      null::public.feedback, (p -> 'feedback') || jsonb_build_object('session_id', p -> 'session' ->> 'id')
    ) as f;
  end if;

  insert into public.usage
    (session_id, step, provider, model, input_tokens, output_tokens, audio_seconds, tts_characters, duration_ms, cost_usd)
  select (p -> 'session' ->> 'id')::uuid, step, provider, model, input_tokens, output_tokens, audio_seconds,
    tts_characters, duration_ms, cost_usd
  from jsonb_populate_recordset(null::public.usage, p -> 'usage');
end;
$$;

-- ---------- Numbers for /dev/stats ----------
-- Mock sessions are never sent here, so every row is a real session.
-- Lengths and costs leave out sessions where the student never spoke, and distress sessions.

create or replace function public.session_stats()
returns jsonb
language sql
stable
set search_path = ''
as $$
  with spoken as (
    select id, extract(epoch from ended_at - started_at) as seconds
    from public.sessions where turn_count > 0
  ),
  costs as (
    select s.id, sum(u.cost_usd) as cost
    from spoken s join public.usage u on u.session_id = s.id
    group by s.id
  ),
  steps as (
    select step, count(*) as calls, avg(duration_ms) as average_ms
    from public.usage group by step
  )
  select jsonb_build_object(
    'sessions', (select count(*) from public.sessions),
    'completed', (select count(*) from public.sessions where ended_how = 'completed'),
    'stopped', (select count(*) from public.sessions where ended_how = 'stopped'),
    'distress', (select count(*) from public.sessions where ended_how = 'distress'),
    'measured', (select count(*) from spoken),
    'averageSeconds', (select avg(seconds) from spoken),
    'costed', (select count(*) from costs),
    'averageCost', (select avg(cost) from costs),
    'highestCost', (select max(cost) from costs),
    'steps', coalesce(
      (select jsonb_agg(jsonb_build_object('step', step, 'calls', calls, 'averageMs', average_ms)
        order by average_ms desc) from steps),
      '[]'::jsonb)
  );
$$;

revoke execute on function public.save_session(jsonb), public.session_stats() from public, anon, authenticated;
grant execute on function public.save_session(jsonb), public.session_stats() to service_role;

-- ---------- Delete everything older than 30 days, every night ----------
-- Supabase Cron is free. Deleting a session also deletes its turns, feedback and usage.

create extension if not exists pg_cron with schema pg_catalog;
select cron.schedule(
  'delete-sessions-after-30-days',
  '17 3 * * *',
  $$delete from public.sessions where created_at < now() - interval '30 days'$$
);
