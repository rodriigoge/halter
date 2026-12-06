import { supabase } from '../../shared/supabase/client';
import type {
  BodyWeightRow,
  PlanExerciseRow,
  PlanRow,
  SessionRow,
  SetRow,
} from '../../shared/supabase/database.types';
import type {
  BodyWeight,
  Plan,
  PlanDraft,
  Session,
  SetLog,
  WorkoutData,
} from './types';

// Every query runs with the signed-in user's token, so row level security
// limits it to the user's own rows.

const PAGE = 1000;

export class WorkoutError extends Error {}

const NETWORK_MESSAGE = 'Sem conexão. Verifique a internet e tente de novo.';

function fail(error: unknown, fallback: string): never {
  if (error instanceof WorkoutError) throw error;
  if (error instanceof TypeError) throw new WorkoutError(NETWORK_MESSAGE);
  throw new WorkoutError(fallback);
}

export function toPlans(plans: PlanRow[], items: PlanExerciseRow[]): Plan[] {
  return plans
    .map((p) => ({
      id: p.id,
      letter: p.letter,
      title: p.title,
      weekday: p.weekday,
      position: p.position,
      exercises: items
        .filter((i) => i.plan_id === p.id)
        .sort((a, b) => a.position - b.position)
        .map((i) => ({
          id: i.id,
          exerciseId: i.exercise_id,
          position: i.position,
          sets: i.sets,
          repsMin: i.reps_min,
          repsMax: i.reps_max,
          note: i.note,
        })),
    }))
    .sort(
      (a, b) => a.position - b.position || a.letter.localeCompare(b.letter),
    );
}

const toSession = (r: SessionRow): Session => ({
  id: r.id,
  planId: r.plan_id,
  date: r.date,
  startedAt: r.started_at,
  finishedAt: r.finished_at,
});

const toSet = (r: SetRow): SetLog => ({
  id: r.id,
  sessionId: r.session_id,
  exerciseId: r.exercise_id,
  setNumber: r.set_number,
  reps: r.reps,
  weightKg: Number(r.weight_kg),
  rir: r.rir,
  kneePain: r.knee_pain,
});

const toWeight = (r: BodyWeightRow): BodyWeight => ({
  id: r.id,
  date: r.date,
  weightKg: Number(r.weight_kg),
  bodyFatPct: r.body_fat_pct === null ? null : Number(r.body_fat_pct),
});

async function allRows<T>(
  query: (
    from: number,
    to: number,
  ) => PromiseLike<{ data: T[] | null; error: unknown }>,
): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await query(from, from + PAGE - 1);
    if (error) throw error;
    rows.push(...(data ?? []));
    if (!data || data.length < PAGE) return rows;
  }
}

export async function loadAll(): Promise<WorkoutData> {
  try {
    const [plans, items, sessions, sets, weights] = await Promise.all([
      allRows<PlanRow>((a, b) =>
        supabase.from('halter_plans').select('*').order('position').range(a, b),
      ),
      allRows<PlanExerciseRow>((a, b) =>
        supabase
          .from('halter_plan_exercises')
          .select('*')
          .order('position')
          .range(a, b),
      ),
      allRows<SessionRow>((a, b) =>
        supabase
          .from('halter_sessions')
          .select('*')
          .order('date', { ascending: false })
          .range(a, b),
      ),
      allRows<SetRow>((a, b) =>
        supabase.from('halter_sets').select('*').order('id').range(a, b),
      ),
      allRows<BodyWeightRow>((a, b) =>
        supabase
          .from('halter_body_weights')
          .select('*')
          .order('date')
          .range(a, b),
      ),
    ]);
    return {
      plans: toPlans(plans, items),
      sessions: sessions.map(toSession),
      sets: sets.map(toSet),
      weights: weights.map(toWeight),
    };
  } catch (error) {
    fail(error, 'Não foi possível carregar seus treinos.');
  }
}

export async function savePlan(draft: PlanDraft, position: number) {
  try {
    const { data, error } = await supabase.rpc('halter_save_plan', {
      p_id: draft.id ?? null,
      p_letter: draft.letter.trim(),
      p_title: draft.title.trim(),
      p_weekday: draft.weekday,
      p_position: position,
      p_exercises: draft.exercises.map((e) => ({
        exerciseId: e.exerciseId,
        sets: e.sets,
        repsMin: e.repsMin,
        repsMax: e.repsMax,
        note: e.note ?? '',
      })),
    });
    if (error) throw error;
    return data;
  } catch (error) {
    fail(error, 'Não foi possível salvar a ficha.');
  }
}

export async function deletePlan(id: string) {
  try {
    const { error } = await supabase.from('halter_plans').delete().eq('id', id);
    if (error) throw error;
  } catch (error) {
    fail(error, 'Não foi possível excluir a ficha.');
  }
}

export type FinishedSet = {
  exerciseId: string;
  setNumber: number;
  reps: number;
  weightKg: number;
  rir: number | null;
  kneePain: number | null;
};

export async function finishSession(input: {
  planId: string | null;
  date: string;
  startedAt: string;
  sets: FinishedSet[];
}) {
  try {
    const { data, error } = await supabase.rpc('halter_finish_session', {
      p_plan_id: input.planId,
      p_date: input.date,
      p_started_at: input.startedAt,
      p_sets: input.sets,
    });
    if (error) throw error;
    return data;
  } catch (error) {
    fail(error, 'Não foi possível salvar o treino.');
  }
}

export async function deleteSession(id: string) {
  try {
    const { error } = await supabase
      .from('halter_sessions')
      .delete()
      .eq('id', id);
    if (error) throw error;
  } catch (error) {
    fail(error, 'Não foi possível excluir o treino.');
  }
}

export async function saveWeight(date: string, weightKg: number) {
  try {
    const { error } = await supabase
      .from('halter_body_weights')
      .upsert({ date, weight_kg: weightKg }, { onConflict: 'user_id,date' });
    if (error) throw error;
  } catch (error) {
    fail(error, 'Não foi possível salvar o peso.');
  }
}
