// A plan ("ficha") is a named list of exercises with a target of sets and
// a rep range. A session is one workout done on a day; each set done is a
// SetLog with reps, load in kg, reps in reserve (RIR) and knee pain 0–10.

export type PlanExercise = {
  id: string;
  exerciseId: string;
  position: number;
  sets: number;
  repsMin: number;
  repsMax: number;
  note: string | null;
  /** Done together with the next exercise (bi-set / tri-set). */
  linkNext: boolean;
};

export type Plan = {
  id: string;
  letter: string;
  title: string;
  /** 0 = Sunday … 6 = Saturday; null when the plan has no fixed day. */
  weekday: number | null;
  position: number;
  exercises: PlanExercise[];
};

export type Session = {
  id: string;
  planId: string | null;
  /** Local calendar day, YYYY-MM-DD. */
  date: string;
  startedAt: string;
  finishedAt: string | null;
};

export type SetLog = {
  id: string;
  sessionId: string;
  exerciseId: string;
  setNumber: number;
  reps: number;
  weightKg: number;
  rir: number | null;
  kneePain: number | null;
};

export type CardioKind = 'esteira' | 'bike';

export type CardioLog = {
  id: string;
  sessionId: string;
  kind: CardioKind;
  durationMin: number;
  distanceKm: number | null;
  speedKmh: number | null;
  inclinePct: number | null;
  level: number | null;
  calories: number | null;
};

export type BodyWeight = {
  id: string;
  date: string;
  weightKg: number;
  bodyFatPct: number | null;
};

export type WorkoutData = {
  plans: Plan[];
  sessions: Session[];
  sets: SetLog[];
  cardio: CardioLog[];
  weights: BodyWeight[];
};

export const EMPTY_DATA: WorkoutData = {
  plans: [],
  sessions: [],
  sets: [],
  cardio: [],
  weights: [],
};

/** A plan being created or edited, before it is saved. */
export type PlanDraft = {
  id?: string;
  letter: string;
  title: string;
  weekday: number | null;
  exercises: (Omit<PlanExercise, 'id' | 'position' | 'linkNext'> & {
    linkNext?: boolean;
  })[];
};

/** The cardio typed during a workout; saved only when marked done. */
export type DraftCardio = {
  kind: CardioKind;
  durationMin: number;
  distanceKm: number;
  speedKmh: number;
  inclinePct: number;
  level: number;
  calories: number;
  done: boolean;
};

/** The workout in progress, kept on the device until it is finished. */
export type ActiveWorkout = {
  planId: string;
  startedAt: string;
  /**
   * Index into the workout steps: the plan's blocks (single exercises,
   * bi-sets, tri-sets), then the abs step, then the cardio step.
   */
  current: number;
  /** Per exercise id: the sets typed so far. */
  logs: Record<string, DraftSet[]>;
  /** Per exercise id: RIR and knee pain of the exercise. */
  feel: Record<string, { rir: number | null; kneePain: number | null }>;
  /** Abs exercise chosen for the abs step; its sets live in `logs`. */
  absId?: string | null;
  /** Per machine: what was done on it; saved only when marked done. */
  cardios?: Record<CardioKind, DraftCardio>;
};

export type DraftSet = { reps: number; weightKg: number; done: boolean };
