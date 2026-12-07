-- Bi-set/tri-set nas fichas e cardio (esteira ou bike) no fim do treino.
--
-- link_next: o exercício é feito junto com o seguinte da ficha, sem descanso.
-- Uma sequência de link_next forma um bi-set (2) ou tri-set (3).
--
-- halter_cardio: um registro por treino, com tempo, distância e a
-- intensidade do aparelho (velocidade e inclinação na esteira, nível na bike).

alter table public.halter_plan_exercises
  add column link_next boolean not null default false;

create table public.halter_cardio (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  session_id uuid not null references public.halter_sessions on delete cascade,
  kind text not null check (kind in ('esteira', 'bike')),
  duration_min numeric(5, 1) not null check (duration_min > 0 and duration_min <= 600),
  distance_km numeric(5, 2) check (distance_km >= 0 and distance_km <= 200),
  speed_kmh numeric(4, 1) check (speed_kmh >= 0 and speed_kmh <= 40),
  incline_pct numeric(4, 1) check (incline_pct >= 0 and incline_pct <= 30),
  level smallint check (level between 0 and 50),
  created_at timestamptz not null default now()
);

create index halter_cardio_session_idx on public.halter_cardio (session_id);
create index halter_cardio_user_idx on public.halter_cardio (user_id);

alter table public.halter_cardio enable row level security;

create policy "halter_cardio_own" on public.halter_cardio
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.halter_sessions s
      where s.id = session_id and s.user_id = (select auth.uid())
    )
  );

-- Salvar ficha: agora grava também o link_next de cada exercício.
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
    (plan_id, exercise_id, position, sets, reps_min, reps_max, note, link_next)
  select v_id,
         e->>'exerciseId',
         (ordinality - 1)::int,
         (e->>'sets')::smallint,
         (e->>'repsMin')::smallint,
         (e->>'repsMax')::smallint,
         nullif(e->>'note', ''),
         coalesce((e->>'linkNext')::boolean, false)
  from jsonb_array_elements(coalesce(p_exercises, '[]'::jsonb)) with ordinality as t(e, ordinality);

  return v_id;
end;
$$;

-- Concluir treino: ganha o cardio (opcional). A versão antiga, sem p_cardio,
-- sai; chamadas sem o parâmetro continuam valendo pelo default.
drop function public.halter_finish_session(uuid, date, timestamptz, jsonb);

create function public.halter_finish_session(
  p_plan_id uuid,
  p_date date,
  p_started_at timestamptz,
  p_sets jsonb,
  p_cardio jsonb default null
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

  if p_cardio is not null and jsonb_typeof(p_cardio) = 'object' then
    insert into public.halter_cardio
      (session_id, kind, duration_min, distance_km, speed_kmh, incline_pct, level)
    values (
      v_id,
      p_cardio->>'kind',
      (p_cardio->>'durationMin')::numeric,
      (p_cardio->>'distanceKm')::numeric,
      (p_cardio->>'speedKmh')::numeric,
      (p_cardio->>'inclinePct')::numeric,
      (p_cardio->>'level')::smallint
    );
  end if;

  return v_id;
end;
$$;

revoke execute on function public.halter_finish_session(uuid, date, timestamptz, jsonb, jsonb) from public, anon;
grant execute on function public.halter_finish_session(uuid, date, timestamptz, jsonb, jsonb) to authenticated;
