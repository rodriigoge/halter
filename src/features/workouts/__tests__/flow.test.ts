import {
  ABS_EXERCISES,
  canLinkNext,
  cardioSummary,
  defaultAbs,
  draftCardio,
  draftCardios,
  finishedCardio,
  normalizeLinks,
  planBlocks,
  workoutSteps,
} from '../flow';
import type { CardioLog, PlanExercise, Session, SetLog } from '../types';

const pe = (exerciseId: string, linkNext = false): PlanExercise => ({
  id: exerciseId,
  exerciseId,
  position: 0,
  sets: 3,
  repsMin: 10,
  repsMax: 10,
  note: null,
  linkNext,
});

const ids = (blocks: { exerciseId: string }[][]) =>
  blocks.map((b) => b.map((e) => e.exerciseId));

describe('planBlocks', () => {
  it('keeps unlinked exercises one per block', () => {
    expect(ids(planBlocks([pe('a'), pe('b')]))).toEqual([['a'], ['b']]);
  });

  it('joins bi-sets and tri-sets', () => {
    const plan = [
      pe('a', true),
      pe('b'),
      pe('c', true),
      pe('d', true),
      pe('e'),
    ];
    expect(ids(planBlocks(plan))).toEqual([
      ['a', 'b'],
      ['c', 'd', 'e'],
    ]);
  });

  it('caps a block at three and ignores a link on the last exercise', () => {
    const plan = [pe('a', true), pe('b', true), pe('c', true), pe('d', true)];
    expect(ids(planBlocks(plan))).toEqual([['a', 'b', 'c'], ['d']]);
  });
});

describe('normalizeLinks', () => {
  it('drops links the blocks do not use', () => {
    const plan = [pe('a', true), pe('b', true), pe('c', true), pe('d', true)];
    expect(normalizeLinks(plan).map((e) => e.linkNext)).toEqual([
      true,
      true,
      false,
      false,
    ]);
  });
});

describe('canLinkNext', () => {
  it('allows joining up to a tri-set', () => {
    const plan = [pe('a', true), pe('b'), pe('c'), pe('d')];
    expect(canLinkNext(plan, 1)).toBe(true);
    expect(canLinkNext(plan, 3)).toBe(false);
  });

  it('refuses a fourth exercise in the block', () => {
    const plan = [pe('a', true), pe('b', true), pe('c'), pe('d')];
    expect(canLinkNext(plan, 2)).toBe(false);
  });
});

describe('workoutSteps', () => {
  it('skips the abs step when the plan already has abs', () => {
    const steps = workoutSteps([pe('supino-reto-barra'), pe('prancha')]);
    expect(steps.map((s) => s.kind)).toEqual(['block', 'block', 'cardio']);
  });

  it('ends every workout with abs and cardio', () => {
    const steps = workoutSteps([pe('a', true), pe('b'), pe('c')]);
    expect(steps.map((s) => s.kind)).toEqual([
      'block',
      'block',
      'abs',
      'cardio',
    ]);
  });
});

const session = (id: string, date: string): Session => ({
  id,
  planId: null,
  date,
  startedAt: `${date}T10:00:00Z`,
  finishedAt: null,
});

describe('defaultAbs', () => {
  const set = (sessionId: string, exerciseId: string): SetLog => ({
    id: `${sessionId}-${exerciseId}`,
    sessionId,
    exerciseId,
    setNumber: 1,
    reps: 12,
    weightKg: 0,
    rir: null,
    kneePain: null,
  });

  it('suggests the last abs exercise done outside the plan', () => {
    const data = {
      sessions: [session('s1', '2026-11-01'), session('s2', '2026-11-10')],
      sets: [set('s1', 'prancha'), set('s2', 'abdominal-supra')],
    };
    expect(defaultAbs(data, [])).toBe('abdominal-supra');
    expect(defaultAbs(data, ['abdominal-supra'])).toBe('prancha');
  });

  it('falls back to the first abs exercise of the library', () => {
    expect(defaultAbs({ sessions: [], sets: [] }, [])).toBe(
      ABS_EXERCISES[0].id,
    );
  });
});

describe('cardio', () => {
  const log = (sessionId: string, patch: Partial<CardioLog>): CardioLog => ({
    id: sessionId,
    sessionId,
    kind: 'esteira',
    durationMin: 20,
    distanceKm: null,
    speedKmh: 6,
    inclinePct: 0,
    level: null,
    calories: null,
    ...patch,
  });
  const data = {
    sessions: [session('s1', '2026-11-01'), session('s2', '2026-11-10')],
    cardio: [
      log('s1', { kind: 'bike', durationMin: 15, level: 8, speedKmh: null }),
      log('s2', { durationMin: 30, speedKmh: 6.5, inclinePct: 2 }),
    ],
  };

  it('prefills from the last time on the same machine', () => {
    expect(draftCardio(data, 'esteira')).toMatchObject({
      kind: 'esteira',
      durationMin: 30,
      speedKmh: 6.5,
    });
    expect(draftCardio(data, 'bike')).toMatchObject({
      kind: 'bike',
      durationMin: 15,
      level: 8,
    });
  });

  it('saves each machine marked done, with its own fields', () => {
    const drafts = draftCardios(data);
    expect(finishedCardio(drafts)).toEqual([]);
    const both = {
      esteira: { ...drafts.esteira, done: true, calories: 250 },
      bike: { ...drafts.bike, done: true },
    };
    expect(finishedCardio(both)).toEqual([
      {
        kind: 'esteira',
        durationMin: 30,
        distanceKm: null,
        speedKmh: 6.5,
        inclinePct: 2,
        level: null,
        calories: 250,
      },
      {
        kind: 'bike',
        durationMin: 15,
        distanceKm: null,
        speedKmh: null,
        inclinePct: null,
        level: 8,
        calories: null,
      },
    ]);
    expect(
      finishedCardio({ ...both, esteira: { ...both.esteira, done: false } }),
    ).toHaveLength(1);
  });

  it('summarizes in Portuguese', () => {
    expect(
      cardioSummary({
        kind: 'esteira',
        durationMin: 30,
        distanceKm: 3.2,
        speedKmh: 6.5,
        inclinePct: 2,
        level: null,
        calories: 250,
      }),
    ).toBe('30 min · 3,2 km · 6,5 km/h · 2% inclinação · 250 kcal');
  });
});
