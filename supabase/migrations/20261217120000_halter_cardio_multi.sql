-- Cardio: esteira, bike ou os dois no mesmo treino, com as calorias do
-- painel do aparelho.
--
-- halter_finish_session passa a aceitar em p_cardio uma lista de registros
-- (um por aparelho). Um objeto só, como o app anterior manda, continua
-- valendo.

alter table public.halter_cardio
  add column calories smallint check (calories between 0 and 5000);

create or replace function public.halter_finish_session(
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

  insert into public.halter_cardio
    (session_id, kind, duration_min, distance_km, speed_kmh, incline_pct, level, calories)
  select v_id,
         c->>'kind',
         (c->>'durationMin')::numeric,
         (c->>'distanceKm')::numeric,
         (c->>'speedKmh')::numeric,
         (c->>'inclinePct')::numeric,
         (c->>'level')::smallint,
         (c->>'calories')::smallint
  from jsonb_array_elements(
    case jsonb_typeof(p_cardio)
      when 'array' then p_cardio
      when 'object' then jsonb_build_array(p_cardio)
      else '[]'::jsonb
    end
  ) as t(c);

  return v_id;
end;
$$;
