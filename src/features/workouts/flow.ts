import { EXERCISES, exerciseById, type Exercise } from '../exercises/catalog';
import type {
  CardioKind,
  CardioLog,
  DraftCardio,
  PlanExercise,
  WorkoutData,
} from './types';

// The order of a workout: the plan's blocks (one exercise, or a bi-set or
// tri-set done back to back), then an abs step (only when the plan has no
// abs exercise of its own: one abs a day) and a cardio step.

/** Longest run of exercises done together. */
export const MAX_BLOCK = 3;

export type WorkoutStep =
  | { kind: 'block'; items: PlanExercise[] }
  | { kind: 'abs' }
  | { kind: 'cardio' };

/**
 * Groups exercises linked with `linkNext` into blocks of up to MAX_BLOCK,
 * in plan order. The last exercise never links onward.
 */
export function planBlocks<T extends { linkNext?: boolean }>(
  exercises: T[],
): T[][] {
  const blocks: T[][] = [];
  let current: T[] = [];
  exercises.forEach((item, i) => {
    current.push(item);
    const links =
      Boolean(item.linkNext) &&
      i < exercises.length - 1 &&
      current.length < MAX_BLOCK;
    if (!links) {
      blocks.push(current);
      current = [];
    }
  });
  return blocks;
}

/** linkNext as the blocks read it: no link past the end or past MAX_BLOCK. */
export function normalizeLinks<T extends { linkNext?: boolean }>(
  exercises: T[],
): (T & { linkNext: boolean })[] {
  return planBlocks(exercises).flatMap((block) =>
    block.map((item, i) => ({ ...item, linkNext: i < block.length - 1 })),
  );
}

/** Whether item `index` may be joined with the next one. */
export function canLinkNext(
  exercises: { linkNext?: boolean }[],
  index: number,
): boolean {
  if (index >= exercises.length - 1) return false;
  const joined = exercises.map((e, i) => ({
    linkNext: i === index ? true : Boolean(e.linkNext),
  }));
  const block = planBlocks(joined).find((b) => b.includes(joined[index]));
  // Joining must not push the next exercise out into a block of its own.
  return block ? block.indexOf(joined[index]) < block.length - 1 : false;
}

/** Whether the plan already has an abs exercise. */
export function planHasAbs(exercises: { exerciseId: string }[]): boolean {
  return exercises.some(
    (pe) => exerciseById(pe.exerciseId)?.group === 'abdomen',
  );
}

export function workoutSteps(exercises: PlanExercise[]): WorkoutStep[] {
  const blocks: WorkoutStep[] = planBlocks(exercises).map((items) => ({
    kind: 'block' as const,
    items,
  }));
  return [
    ...blocks,
    ...(planHasAbs(exercises) ? [] : [{ kind: 'abs' as const }]),
    { kind: 'cardio' },
  ];
}

/** "Bi-set", "Tri-set" or null for a single exercise. */
export function blockLabel(size: number): string | null {
  if (size === 2) return 'Bi-set';
  if (size === 3) return 'Tri-set';
  return null;
}

export const ABS_EXERCISES: Exercise[] = EXERCISES.filter(
  (e) => e.group === 'abdomen',
);

/** Abs exercise to suggest: the last one done that is not in the plan. */
export function defaultAbs(
  data: Pick<WorkoutData, 'sessions' | 'sets'>,
  planExerciseIds: string[],
): string {
  const options = ABS_EXERCISES.filter((e) => !planExerciseIds.includes(e.id));
  const ids = new Set(options.map((e) => e.id));
  const dates = new Map(data.sessions.map((s) => [s.id, s.date]));
  let best: { id: string; date: string } | null = null;
  for (const s of data.sets) {
    if (!ids.has(s.exerciseId)) continue;
    const date = dates.get(s.sessionId);
    if (date && (!best || date > best.date)) best = { id: s.exerciseId, date };
  }
  return best?.id ?? options[0]?.id ?? ABS_EXERCISES[0].id;
}

export const CARDIO_MACHINES: Record<
  CardioKind,
  { label: string; name: string; source: string }
> = {
  esteira: { label: 'Esteira', name: 'Esteira', source: 'Jogging_Treadmill' },
  bike: {
    label: 'Bike',
    name: 'Bicicleta ergométrica',
    source: 'Bicycling_Stationary',
  },
};

/** The most recent cardio, of one kind or of any. */
export function lastCardio(
  data: Pick<WorkoutData, 'sessions' | 'cardio'>,
  kind?: CardioKind,
): (CardioLog & { date: string }) | null {
  const dates = new Map(data.sessions.map((s) => [s.id, s.date]));
  let best: (CardioLog & { date: string }) | null = null;
  for (const c of data.cardio) {
    if (kind && c.kind !== kind) continue;
    const date = dates.get(c.sessionId);
    if (date && (!best || date > best.date)) best = { ...c, date };
  }
  return best;
}

export const CARDIO_KINDS = Object.keys(CARDIO_MACHINES) as CardioKind[];

/** Cardio fields prefilled from the last time on that machine. */
export function draftCardio(
  data: Pick<WorkoutData, 'sessions' | 'cardio'>,
  kind: CardioKind,
): DraftCardio {
  const last = lastCardio(data, kind);
  return {
    kind,
    durationMin: last?.durationMin ?? 20,
    distanceKm: last?.distanceKm ?? 0,
    speedKmh: last?.speedKmh ?? 6,
    inclinePct: last?.inclinePct ?? 0,
    level: last?.level ?? 5,
    calories: last?.calories ?? 0,
    done: false,
  };
}

/** One draft per machine, both off until marked as done. */
export function draftCardios(
  data: Pick<WorkoutData, 'sessions' | 'cardio'>,
): Record<CardioKind, DraftCardio> {
  return Object.fromEntries(
    CARDIO_KINDS.map((k) => [k, draftCardio(data, k)]),
  ) as Record<CardioKind, DraftCardio>;
}

/** The cardio to save: each machine marked done, with its own fields. */
export function finishedCardio(
  drafts: Partial<Record<CardioKind, DraftCardio>> | undefined,
): Omit<CardioLog, 'id' | 'sessionId'>[] {
  return CARDIO_KINDS.map((k) => drafts?.[k])
    .filter((d): d is DraftCardio => Boolean(d?.done && d.durationMin > 0))
    .map((d) => {
      const treadmill = d.kind === 'esteira';
      return {
        kind: d.kind,
        durationMin: d.durationMin,
        distanceKm: d.distanceKm > 0 ? d.distanceKm : null,
        speedKmh: treadmill ? d.speedKmh : null,
        inclinePct: treadmill ? d.inclinePct : null,
        level: treadmill ? null : Math.round(d.level),
        calories: d.calories > 0 ? Math.round(d.calories) : null,
      };
    });
}

/** "30 min · 3,2 km · 6,5 km/h · 2% inclinação · 250 kcal" */
export function cardioSummary(c: {
  kind: CardioKind;
  durationMin: number;
  distanceKm: number | null;
  speedKmh: number | null;
  inclinePct: number | null;
  level: number | null;
  calories?: number | null;
}): string {
  const n = (v: number) => String(v).replace('.', ',');
  const parts = [`${n(c.durationMin)} min`];
  if (c.distanceKm) parts.push(`${n(c.distanceKm)} km`);
  if (c.kind === 'esteira') {
    if (c.speedKmh !== null) parts.push(`${n(c.speedKmh)} km/h`);
    if (c.inclinePct) parts.push(`${n(c.inclinePct)}% inclinação`);
  } else if (c.level !== null) parts.push(`nível ${c.level}`);
  if (c.calories) parts.push(`${c.calories} kcal`);
  return parts.join(' · ');
}
