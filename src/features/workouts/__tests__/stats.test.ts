import {
  formatKg,
  formatVolume,
  lastPerformance,
  nextPlan,
  personalRecords,
  relativeDay,
  setsByGroup,
  targetLabel,
  topSet,
  volumeKg,
} from '../stats';
import type { Plan, Session, SetLog } from '../types';

const session = (
  id: string,
  date: string,
  planId: string | null = null,
): Session => ({
  id,
  planId,
  date,
  startedAt: `${date}T10:00:00.000Z`,
  finishedAt: null,
});

const set = (
  sessionId: string,
  exerciseId: string,
  setNumber: number,
  reps: number,
  weightKg: number,
): SetLog => ({
  id: `${sessionId}-${exerciseId}-${setNumber}`,
  sessionId,
  exerciseId,
  setNumber,
  reps,
  weightKg,
  rir: null,
  kneePain: null,
});

const plan = (
  id: string,
  letter: string,
  position: number,
  weekday: number | null = null,
): Plan => ({
  id,
  letter,
  title: `Treino ${letter}`,
  weekday,
  position,
  exercises: [],
});

describe('lastPerformance', () => {
  const sessions = [session('s1', '2026-11-20'), session('s2', '2026-11-27')];
  const sets = [
    set('s1', 'supino', 1, 10, 30),
    set('s2', 'supino', 2, 8, 34),
    set('s2', 'supino', 1, 10, 32),
    set('s2', 'remada', 1, 12, 40),
  ];

  it('returns the latest day with its sets in order', () => {
    const last = lastPerformance({ sessions, sets }, 'supino');
    expect(last?.date).toBe('2026-11-27');
    expect(last?.sets.map((s) => s.setNumber)).toEqual([1, 2]);
  });

  it('ignores days on or after `before`', () => {
    expect(
      lastPerformance({ sessions, sets }, 'supino', '2026-11-27')?.date,
    ).toBe('2026-11-20');
  });

  it('is null for an exercise never done', () => {
    expect(lastPerformance({ sessions, sets }, 'agachamento')).toBeNull();
  });
});

describe('records and volume', () => {
  const sessions = [session('s1', '2026-11-20'), session('s2', '2026-11-27')];
  const sets = [
    set('s1', 'supino', 1, 10, 30),
    set('s2', 'supino', 1, 6, 34),
    set('s2', 'supino', 2, 8, 34),
    set('s2', 'barra-fixa', 1, 8, 0),
  ];

  it('topSet prefers weight, then reps', () => {
    expect(
      topSet(
        sets.filter((s) => s.sessionId === 's2' && s.exerciseId === 'supino'),
      )?.reps,
    ).toBe(8);
    expect(topSet([])).toBeNull();
  });

  it('personalRecords skips body weight and keeps the best set', () => {
    expect(personalRecords({ sessions, sets })).toEqual([
      { exerciseId: 'supino', weightKg: 34, reps: 8, date: '2026-11-27' },
    ]);
  });

  it('volumeKg sums reps × kg', () => {
    expect(volumeKg(sets)).toBe(300 + 204 + 272);
  });
});

describe('setsByGroup', () => {
  it('counts every group, unknown exercises ignored', () => {
    const counts = setsByGroup([set('s1', 'nao-existe', 1, 10, 10)]);
    expect(Object.values(counts).every((n) => n === 0)).toBe(true);
    expect(Object.keys(counts)).toHaveLength(7);
  });
});

describe('nextPlan', () => {
  const a = plan('a', 'A', 0);
  const b = plan('b', 'B', 1);
  const c = plan('c', 'C', 2);

  it('is null without plans', () => {
    expect(nextPlan([], [], '2026-12-07')).toBeNull();
  });

  it('rotates after the last plan trained', () => {
    const sessions = [session('s1', '2026-12-04', 'b')];
    expect(nextPlan([a, b, c], sessions, '2026-12-07')).toEqual({
      plan: c,
      date: '2026-12-07',
    });
  });

  it('starts with the first plan and moves to tomorrow after training today', () => {
    expect(nextPlan([b, a], [], '2026-12-07')?.plan.id).toBe('a');
    const sessions = [session('s1', '2026-12-07', 'a')];
    expect(nextPlan([a, b], sessions, '2026-12-07')).toEqual({
      plan: b,
      date: '2026-12-08',
    });
  });

  it('uses the nearest weekday when plans have days', () => {
    // 2026-12-07 is a Monday.
    const mon = plan('a', 'A', 0, 1);
    const wed = plan('b', 'B', 1, 3);
    expect(nextPlan([mon, wed], [], '2026-12-07')).toEqual({
      plan: mon,
      date: '2026-12-07',
    });
    const sessions = [session('s1', '2026-12-07', 'a')];
    expect(nextPlan([mon, wed], sessions, '2026-12-07')).toEqual({
      plan: wed,
      date: '2026-12-09',
    });
  });
});

describe('formatting', () => {
  it('formats kg, volume, targets and days', () => {
    expect(formatKg(30)).toBe('30 kg');
    expect(formatKg(32.5)).toBe('32,5 kg');
    expect(formatKg(0)).toBe('peso do corpo');
    expect(formatKg(32.5, false)).toBe('32,5');
    expect(formatVolume(34120)).toEqual({ value: '34,1', unit: 't' });
    expect(formatVolume(850.4)).toEqual({ value: '850', unit: 'kg' });
    expect(targetLabel(3, 8, 10)).toBe('3 × 8–10');
    expect(targetLabel(4, 12, 12)).toBe('4 × 12');
    expect(relativeDay('2026-12-07', '2026-12-07')).toBe('Hoje');
    expect(relativeDay('2026-12-08', '2026-12-07')).toBe('Amanhã');
  });
});
