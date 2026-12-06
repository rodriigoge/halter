import { addDays, daysBetween, weekdayOf, WEEKDAYS } from '../../shared/dates';
import { exerciseById, GROUPS, type MuscleGroup } from '../exercises/catalog';
import type { Plan, Session, SetLog, WorkoutData } from './types';

// Pure numbers behind the home, the workout and the progress screens.

export type Performance = { date: string; sets: SetLog[] };

function sessionDates(sessions: Session[]): Map<string, string> {
  return new Map(sessions.map((s) => [s.id, s.date]));
}

/** The most recent day the exercise was done, with its sets in order. */
export function lastPerformance(
  data: Pick<WorkoutData, 'sessions' | 'sets'>,
  exerciseId: string,
  before?: string,
): Performance | null {
  const dates = sessionDates(data.sessions);
  let best: { date: string; sessionId: string } | null = null;
  for (const set of data.sets) {
    if (set.exerciseId !== exerciseId) continue;
    const date = dates.get(set.sessionId);
    if (!date || (before && date >= before)) continue;
    if (!best || date > best.date) best = { date, sessionId: set.sessionId };
  }
  if (!best) return null;
  const sets = data.sets
    .filter(
      (s) => s.sessionId === best.sessionId && s.exerciseId === exerciseId,
    )
    .sort((a, b) => a.setNumber - b.setNumber);
  return { date: best.date, sets };
}

/** Heaviest set of the day (ties: more reps). */
export function topSet(sets: SetLog[]): SetLog | null {
  let top: SetLog | null = null;
  for (const s of sets) {
    if (
      !top ||
      s.weightKg > top.weightKg ||
      (s.weightKg === top.weightKg && s.reps > top.reps)
    )
      top = s;
  }
  return top;
}

export type PersonalRecord = {
  exerciseId: string;
  weightKg: number;
  reps: number;
  date: string;
};

/** Best set ever per exercise, heaviest first. Body-weight sets are skipped. */
export function personalRecords(
  data: Pick<WorkoutData, 'sessions' | 'sets'>,
): PersonalRecord[] {
  const dates = sessionDates(data.sessions);
  const best = new Map<string, PersonalRecord>();
  for (const s of data.sets) {
    if (s.weightKg <= 0) continue;
    const date = dates.get(s.sessionId);
    if (!date) continue;
    const current = best.get(s.exerciseId);
    if (
      !current ||
      s.weightKg > current.weightKg ||
      (s.weightKg === current.weightKg && s.reps > current.reps)
    ) {
      best.set(s.exerciseId, {
        exerciseId: s.exerciseId,
        weightKg: s.weightKg,
        reps: s.reps,
        date,
      });
    }
  }
  return [...best.values()].sort((a, b) => b.weightKg - a.weightKg);
}

/** Sessions whose day falls in [from, to], inclusive. */
export function sessionsBetween(
  sessions: Session[],
  from: string,
  to: string,
): Session[] {
  return sessions.filter((s) => s.date >= from && s.date <= to);
}

export function setsOf(sets: SetLog[], sessions: Session[]): SetLog[] {
  const ids = new Set(sessions.map((s) => s.id));
  return sets.filter((s) => ids.has(s.sessionId));
}

/** Sum of reps × kg. */
export function volumeKg(sets: SetLog[]): number {
  return sets.reduce((sum, s) => sum + s.reps * s.weightKg, 0);
}

/** Number of sets per muscle group, every group present (0 when none). */
export function setsByGroup(sets: SetLog[]): Record<MuscleGroup, number> {
  const out = Object.fromEntries(GROUPS.map((g) => [g.id, 0])) as Record<
    MuscleGroup,
    number
  >;
  for (const s of sets) {
    const ex = exerciseById(s.exerciseId);
    if (ex) out[ex.group] += 1;
  }
  return out;
}

/** The groups a plan works, in the order of GROUPS. */
export function planGroups(plan: Plan): MuscleGroup[] {
  const present = new Set(
    plan.exercises
      .map((pe) => exerciseById(pe.exerciseId)?.group)
      .filter((g): g is MuscleGroup => Boolean(g)),
  );
  return GROUPS.map((g) => g.id).filter((g) => present.has(g));
}

export function planSetCount(plan: Plan): number {
  return plan.exercises.reduce((sum, pe) => sum + pe.sets, 0);
}

/** Exercises of the plan whose knee impact is high. */
export function highKneeExercises(plan: Plan): string[] {
  return plan.exercises
    .map((pe) => exerciseById(pe.exerciseId))
    .filter((e) => e?.knee === 'alto')
    .map((e) => e!.name);
}

export type NextPlan = { plan: Plan; date: string };

/**
 * The next workout from `day` on: the plan with the nearest weekday (today
 * counts unless it was already trained today). Without weekdays, the plan
 * after the last one trained.
 */
export function nextPlan(
  plans: Plan[],
  sessions: Session[],
  day: string,
): NextPlan | null {
  if (plans.length === 0) return null;
  const trainedToday = sessions.some((s) => s.date === day);
  const withDay = plans.filter((p) => p.weekday !== null);
  if (withDay.length > 0) {
    for (let offset = trainedToday ? 1 : 0; offset < 8; offset++) {
      const date = addDays(day, offset);
      const plan = withDay.find((p) => p.weekday === weekdayOf(date));
      if (plan) return { plan, date };
    }
  }
  const ordered = [...plans].sort((a, b) => a.position - b.position);
  const last = [...sessions]
    .filter((s) => s.planId)
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt))[0];
  const index = last ? ordered.findIndex((p) => p.id === last.planId) : -1;
  return {
    plan: ordered[(index + 1) % ordered.length],
    date: trainedToday ? addDays(day, 1) : day,
  };
}

/** "hoje", "amanhã" or the weekday name. */
export function relativeDay(date: string, day: string): string {
  const diff = daysBetween(day, date);
  if (diff === 0) return 'Hoje';
  if (diff === 1) return 'Amanhã';
  return WEEKDAYS[weekdayOf(date)];
}

/** "3 × 8–10" or "3 × 10". */
export function targetLabel(sets: number, repsMin: number, repsMax: number) {
  return `${sets} × ${repsMin === repsMax ? repsMin : `${repsMin}–${repsMax}`}`;
}

/** "30 kg", "32,5 kg", or "peso do corpo" for 0. */
export function formatKg(kg: number, unit = true): string {
  if (kg <= 0) return 'peso do corpo';
  const text = Number.isInteger(kg)
    ? String(kg)
    : kg.toFixed(1).replace('.', ',');
  return unit ? `${text} kg` : text;
}

/** "34,1 t" for volumes from a ton up, else "850 kg". */
export function formatVolume(kg: number): { value: string; unit: string } {
  if (kg >= 1000)
    return { value: (kg / 1000).toFixed(1).replace('.', ','), unit: 't' };
  return { value: String(Math.round(kg)), unit: 'kg' };
}
