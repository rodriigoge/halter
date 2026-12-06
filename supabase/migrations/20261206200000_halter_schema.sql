-- Halter: fichas de treino e registro de séries. Vive no mesmo projeto
-- Supabase do Ritmo e do Contta, por isso toda tabela leva o prefixo
-- halter_. Cada linha pertence a um usuário e as políticas de RLS só deixam
-- cada um ver e mudar o que é seu.
--
-- Os exercícios em si ficam no app (catálogo da free-exercise-db traduzido);
-- aqui guardamos só o id do catálogo (exercise_id).

create table public.halter_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  letter text not null check (char_length(trim(letter)) between 1 and 3),
  title text not null check (char_length(trim(title)) between 1 and 60),
  weekday smallint check (weekday between 0 and 6),
  position int not null default 0,
  created_at timestamptz not null default now()
);

create table public.halter_plan_exercises (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  plan_id uuid not null references public.halter_plans on delete cascade,
  exercise_id text not null check (char_length(exercise_id) between 1 and 80),
  position int not null default 0,
  sets smallint not null default 3 check (sets between 1 and 20),
  reps_min smallint not null default 8 check (reps_min between 1 and 200),
  reps_max smallint not null default 12 check (reps_max between 1 and 200),
  note text check (char_length(note) <= 200),
  check (reps_min <= reps_max)
);

create table public.halter_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  plan_id uuid references public.halter_plans on delete set null,
  date date not null,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  source text not null default 'app' check (source in ('app', 'diario'))
);

create table public.halter_sets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  session_id uuid not null references public.halter_sessions on delete cascade,
  exercise_id text not null check (char_length(exercise_id) between 1 and 80),
  set_number smallint not null check (set_number between 1 and 50),
  reps smallint not null check (reps between 0 and 500),
  weight_kg numeric(6, 2) not null default 0 check (weight_kg >= 0),
  rir smallint check (rir between 0 and 10),
  knee_pain smallint check (knee_pain between 0 and 10),
  created_at timestamptz not null default now()
);

create table public.halter_body_weights (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  date date not null,
  weight_kg numeric(5, 2) not null check (weight_kg between 20 and 400),
  body_fat_pct numeric(4, 1) check (body_fat_pct between 1 and 70),
  unique (user_id, date)
);

create index halter_plans_user_idx on public.halter_plans (user_id, position);
create index halter_plan_exercises_plan_idx on public.halter_plan_exercises (plan_id, position);
create index halter_plan_exercises_user_idx on public.halter_plan_exercises (user_id);
create index halter_sessions_user_date_idx on public.halter_sessions (user_id, date desc);
create index halter_sessions_plan_idx on public.halter_sessions (plan_id);
create index halter_sets_session_idx on public.halter_sets (session_id);
create index halter_sets_user_exercise_idx on public.halter_sets (user_id, exercise_id);

alter table public.halter_plans enable row level security;
alter table public.halter_plan_exercises enable row level security;
alter table public.halter_sessions enable row level security;
alter table public.halter_sets enable row level security;
alter table public.halter_body_weights enable row level security;

-- Uma política por tabela para tudo (select, insert, update, delete): só as
-- linhas do próprio usuário.
create policy "halter_plans_own" on public.halter_plans
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "halter_plan_exercises_own" on public.halter_plan_exercises
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.halter_plans p
      where p.id = plan_id and p.user_id = (select auth.uid())
    )
  );

create policy "halter_sessions_own" on public.halter_sessions
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and (
      plan_id is null
      or exists (
        select 1 from public.halter_plans p
        where p.id = plan_id and p.user_id = (select auth.uid())
      )
    )
  );

create policy "halter_sets_own" on public.halter_sets
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.halter_sessions s
      where s.id = session_id and s.user_id = (select auth.uid())
    )
  );

create policy "halter_body_weights_own" on public.halter_body_weights
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Salva uma ficha inteira (cabeçalho e exercícios) numa transação só.
create or replace function public.halter_save_plan(
  p_id uuid,
  p_letter text,
  p_title text,
  p_weekday smallint,
  p_position int,
  p_exercises jsonb
) returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_id uuid := coalesce(p_id, gen_random_uuid());
begin
  insert into public.halter_plans (id, letter, title, weekday, position)
  values (v_id, p_letter, p_title, p_weekday, p_position)
  on conflict (id) do update
    set letter = excluded.letter,
        title = excluded.title,
        weekday = excluded.weekday,
        position = excluded.position;

  delete from public.halter_plan_exercises where plan_id = v_id;

  insert into public.halter_plan_exercises
    (plan_id, exercise_id, position, sets, reps_min, reps_max, note)
  select v_id,
         e->>'exerciseId',
         (ordinality - 1)::int,
         (e->>'sets')::smallint,
         (e->>'repsMin')::smallint,
         (e->>'repsMax')::smallint,
         nullif(e->>'note', '')
  from jsonb_array_elements(coalesce(p_exercises, '[]'::jsonb)) with ordinality as t(e, ordinality);

  return v_id;
end;
$$;

-- Grava um treino concluído com todas as séries numa transação só.
create or replace function public.halter_finish_session(
  p_plan_id uuid,
  p_date date,
  p_started_at timestamptz,
  p_sets jsonb
) returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_id uuid;
begin
  insert into public.halter_sessions (plan_id, date, started_at, finished_at)
  values (p_plan_id, p_date, p_started_at, now())
  returning id into v_id;

  insert into public.halter_sets
    (session_id, exercise_id, set_number, reps, weight_kg, rir, knee_pain)
  select v_id,
         s->>'exerciseId',
         (s->>'setNumber')::smallint,
         (s->>'reps')::smallint,
         (s->>'weightKg')::numeric,
         (s->>'rir')::smallint,
         (s->>'kneePain')::smallint
  from jsonb_array_elements(coalesce(p_sets, '[]'::jsonb)) as t(s);

  return v_id;
end;
$$;

revoke execute on function public.halter_save_plan(uuid, text, text, smallint, int, jsonb) from public, anon;
revoke execute on function public.halter_finish_session(uuid, date, timestamptz, jsonb) from public, anon;
grant execute on function public.halter_save_plan(uuid, text, text, smallint, int, jsonb) to authenticated;
grant execute on function public.halter_finish_session(uuid, date, timestamptz, jsonb) to authenticated;
