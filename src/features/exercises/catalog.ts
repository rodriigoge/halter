import data from './catalog.json';

// The exercise library: curated from free-exercise-db (public domain,
// github.com/yuhonas/free-exercise-db), with names and steps in Portuguese.
// `npm run catalog:check` confirms every `source` exists in the dataset.

export type MuscleGroup =
  'peito' | 'costas' | 'ombros' | 'biceps' | 'triceps' | 'abdomen' | 'pernas';

export type LegPart =
  'quadriceps' | 'posterior' | 'gluteos' | 'adutores' | 'panturrilha';

export type KneeImpact = 'baixo' | 'médio' | 'alto';

export type Exercise = {
  id: string;
  name: string;
  group: MuscleGroup;
  sub?: LegPart;
  equipment: string;
  knee: KneeImpact;
  source: string;
  steps: string[];
};

export const GROUPS: { id: MuscleGroup; label: string }[] = [
  { id: 'peito', label: 'Peito' },
  { id: 'costas', label: 'Costas' },
  { id: 'ombros', label: 'Ombros' },
  { id: 'biceps', label: 'Bíceps' },
  { id: 'triceps', label: 'Tríceps' },
  { id: 'abdomen', label: 'Abdômen' },
  { id: 'pernas', label: 'Pernas' },
];

export const GROUP_LABEL = Object.fromEntries(
  GROUPS.map((g) => [g.id, g.label]),
) as Record<MuscleGroup, string>;

export const LEG_LABEL: Record<LegPart, string> = {
  quadriceps: 'Quadríceps',
  posterior: 'Posterior',
  gluteos: 'Glúteos',
  adutores: 'Adutores',
  panturrilha: 'Panturrilha',
};

/** One pastel per group, the same in both themes. */
export const GROUP_COLOR: Record<MuscleGroup, string> = {
  peito: '#F9B26B',
  costas: '#8EC9F0',
  ombros: '#B9A8F5',
  biceps: '#F29BC4',
  triceps: '#F5DC7A',
  abdomen: '#C9C6BE',
  pernas: '#8ED9B8',
};

export const KNEE_COLOR: Record<KneeImpact, string> = {
  baixo: '#8FE3B0',
  médio: '#F5C451',
  alto: '#F2836B',
};

export const EXERCISES = data as Exercise[];

const BY_ID = new Map(EXERCISES.map((e) => [e.id, e]));

export function exerciseById(id: string): Exercise | undefined {
  return BY_ID.get(id);
}

/** Label for the muscle line: "Quadríceps" for legs, else the group. */
export function muscleLabel(exercise: Exercise): string {
  return exercise.sub ? LEG_LABEL[exercise.sub] : GROUP_LABEL[exercise.group];
}

const IMAGE_BASE =
  'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/';

/** Start and end photos of the movement. */
export function exerciseImages(
  exercise: Pick<Exercise, 'source'>,
): [string, string] {
  return [
    `${IMAGE_BASE}${exercise.source}/0.jpg`,
    `${IMAGE_BASE}${exercise.source}/1.jpg`,
  ];
}

/** Accent-insensitive search on the name and the muscle label. */
export function normalize(text: string): string {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

export function searchExercises({
  query = '',
  group,
  hideHighKnee = false,
}: {
  query?: string;
  group?: MuscleGroup | null;
  hideHighKnee?: boolean;
}): Exercise[] {
  const q = normalize(query.trim());
  return EXERCISES.filter(
    (e) =>
      (!group || e.group === group) &&
      (!hideHighKnee || e.knee !== 'alto') &&
      (!q ||
        normalize(e.name).includes(q) ||
        normalize(muscleLabel(e)).includes(q)),
  );
}
