import Storage from 'expo-sqlite/kv-store';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { today } from '../../shared/dates';
import { defaultAbs, draftCardios, finishedCardio, planHasAbs } from './flow';
import * as repo from './repository';
import { lastPerformance } from './stats';
import {
  EMPTY_DATA,
  type ActiveWorkout,
  type DraftSet,
  type Plan,
  type PlanDraft,
  type WorkoutData,
} from './types';

// Keeps the user's plans and history in memory and in a local cache, so the
// app opens with the last known data and then refreshes from Supabase. The
// workout in progress lives only on the device until it is finished.

export type WorkoutState = WorkoutData & {
  status: 'loading' | 'ready';
  error: string | null;
  planById: Map<string, Plan>;
  active: ActiveWorkout | null;
  reload: () => Promise<void>;
  savePlan: (draft: PlanDraft) => Promise<string>;
  deletePlan: (id: string) => Promise<void>;
  startWorkout: (planId: string) => ActiveWorkout;
  updateActive: (update: (current: ActiveWorkout) => ActiveWorkout) => void;
  finishWorkout: () => Promise<void>;
  discardWorkout: () => void;
  saveWeight: (weightKg: number, date?: string) => Promise<void>;
};

const WorkoutContext = createContext<WorkoutState | null>(null);

const cacheKey = (userId: string) => `halter.cache.${userId}`;
const activeKey = (userId: string) => `halter.active.${userId}`;

function readJson<T>(key: string): T | null {
  try {
    const raw = Storage.getItemSync(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function writeJson(key: string, value: unknown) {
  void Storage.setItem(key, JSON.stringify(value)).catch(() => {});
}

export function clearWorkoutCache(userId: string) {
  void Storage.removeItem(cacheKey(userId)).catch(() => {});
  void Storage.removeItem(activeKey(userId)).catch(() => {});
}

const messageOf = (error: unknown) =>
  error instanceof Error && error.message
    ? error.message
    : 'Algo deu errado. Tente de novo.';

/** Sets prefilled from the last time the exercise was done. */
export function prefillSets(
  data: Pick<WorkoutData, 'sessions' | 'sets'>,
  exerciseId: string,
  sets: number,
  repsMin: number,
): DraftSet[] {
  const last = lastPerformance(data, exerciseId);
  return Array.from({ length: sets }, (_, i) => {
    const previous = last?.sets[i] ?? last?.sets[last.sets.length - 1];
    return {
      reps: previous?.reps ?? repsMin,
      weightKg: previous?.weightKg ?? 0,
      done: false,
    };
  });
}

export function WorkoutProvider({
  userId,
  children,
}: {
  userId: string;
  children: ReactNode;
}) {
  const cached = useMemo(
    () => readJson<WorkoutData>(cacheKey(userId)),
    [userId],
  );
  const [data, setData] = useState<WorkoutData>(
    cached ? { ...EMPTY_DATA, ...cached } : EMPTY_DATA,
  );
  const [status, setStatus] = useState<'loading' | 'ready'>(
    cached ? 'ready' : 'loading',
  );
  const [error, setError] = useState<string | null>(null);
  const [active, setActive] = useState<ActiveWorkout | null>(() =>
    readJson<ActiveWorkout>(activeKey(userId)),
  );
  const dataRef = useRef(data);

  const reload = useCallback(async () => {
    try {
      const next = await repo.loadAll();
      dataRef.current = next;
      setData(next);
      writeJson(cacheKey(userId), next);
      setError(null);
    } catch (e) {
      setError(messageOf(e));
    } finally {
      setStatus('ready');
    }
  }, [userId]);

  useEffect(() => {
    void (async () => {
      await reload();
    })();
  }, [reload]);

  const persistActive = useCallback(
    (next: ActiveWorkout | null) => {
      setActive(next);
      if (next) writeJson(activeKey(userId), next);
      else void Storage.removeItem(activeKey(userId)).catch(() => {});
    },
    [userId],
  );

  const savePlan = useCallback(
    async (draft: PlanDraft) => {
      const plans = dataRef.current.plans;
      const existing = draft.id ? plans.find((p) => p.id === draft.id) : null;
      const position = existing
        ? existing.position
        : plans.reduce((max, p) => Math.max(max, p.position + 1), 0);
      const id = await repo.savePlan(draft, position);
      await reload();
      return id;
    },
    [reload],
  );

  const deletePlan = useCallback(
    async (id: string) => {
      await repo.deletePlan(id);
      if (active?.planId === id) persistActive(null);
      await reload();
    },
    [reload, active, persistActive],
  );

  const startWorkout = useCallback(
    (planId: string) => {
      if (active && active.planId === planId) return active;
      const plan = dataRef.current.plans.find((p) => p.id === planId);
      const logs: ActiveWorkout['logs'] = {};
      for (const pe of plan?.exercises ?? []) {
        logs[pe.exerciseId] = prefillSets(
          dataRef.current,
          pe.exerciseId,
          pe.sets,
          pe.repsMin,
        );
      }
      const exercises = plan?.exercises ?? [];
      // One abs a day: the abs step only exists when the plan has none.
      const absId = planHasAbs(exercises)
        ? null
        : defaultAbs(
            dataRef.current,
            exercises.map((pe) => pe.exerciseId),
          );
      if (absId) logs[absId] ??= prefillSets(dataRef.current, absId, 3, 12);
      const next: ActiveWorkout = {
        planId,
        startedAt: new Date().toISOString(),
        current: 0,
        logs,
        feel: {},
        absId,
        cardios: draftCardios(dataRef.current),
      };
      persistActive(next);
      return next;
    },
    [active, persistActive],
  );

  const updateActive = useCallback(
    (update: (current: ActiveWorkout) => ActiveWorkout) => {
      setActive((current) => {
        if (!current) return current;
        const next = update(current);
        writeJson(activeKey(userId), next);
        return next;
      });
    },
    [userId],
  );

  const finishWorkout = useCallback(async () => {
    if (!active) return;
    const plan = dataRef.current.plans.find((p) => p.id === active.planId);
    // Only the plan's exercises and the abs exercise chosen last count; an
    // abs exercise swapped out midway is left behind.
    const counted = new Set(plan?.exercises.map((pe) => pe.exerciseId));
    if (active.absId && plan && !planHasAbs(plan.exercises))
      counted.add(active.absId);
    const sets: repo.FinishedSet[] = [];
    for (const [exerciseId, logs] of Object.entries(active.logs)) {
      if (plan && !counted.has(exerciseId)) continue;
      const feel = active.feel[exerciseId];
      logs
        .filter((s) => s.done)
        .forEach((s, i) =>
          sets.push({
            exerciseId,
            setNumber: i + 1,
            reps: s.reps,
            weightKg: s.weightKg,
            rir: feel?.rir ?? null,
            kneePain: feel?.kneePain ?? null,
          }),
        );
    }
    await repo.finishSession({
      planId: active.planId,
      date: today(),
      startedAt: active.startedAt,
      sets,
      cardio: finishedCardio(active.cardios),
    });
    persistActive(null);
    await reload();
  }, [active, persistActive, reload]);

  const discardWorkout = useCallback(
    () => persistActive(null),
    [persistActive],
  );

  const saveWeight = useCallback(
    async (weightKg: number, date = today()) => {
      await repo.saveWeight(date, weightKg);
      await reload();
    },
    [reload],
  );

  const value = useMemo<WorkoutState>(
    () => ({
      ...data,
      status,
      error,
      planById: new Map(data.plans.map((p) => [p.id, p])),
      active,
      reload,
      savePlan,
      deletePlan,
      startWorkout,
      updateActive,
      finishWorkout,
      discardWorkout,
      saveWeight,
    }),
    [
      data,
      status,
      error,
      active,
      reload,
      savePlan,
      deletePlan,
      startWorkout,
      updateActive,
      finishWorkout,
      discardWorkout,
      saveWeight,
    ],
  );
  return (
    <WorkoutContext.Provider value={value}>{children}</WorkoutContext.Provider>
  );
}

export function useWorkouts(): WorkoutState {
  const value = useContext(WorkoutContext);
  if (!value) throw new Error('useWorkouts fora do WorkoutProvider');
  return value;
}
