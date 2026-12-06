import { EXERCISES, exerciseById, searchExercises } from '../catalog';
import { TEMPLATES } from '../../workouts/templates';

describe('catalog', () => {
  it('has unique ids and steps for every exercise', () => {
    const ids = EXERCISES.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const e of EXERCISES) expect(e.steps.length).toBeGreaterThan(0);
  });

  it('templates only use exercises from the catalog', () => {
    for (const t of TEMPLATES)
      for (const p of t.plans)
        for (const pe of p.exercises)
          expect(exerciseById(pe.exerciseId)).toBeDefined();
  });

  it('searches ignoring accents and filters by group and knee', () => {
    const peito = searchExercises({
      query: '',
      group: 'peito',
      hideHighKnee: false,
    });
    expect(peito.length).toBeGreaterThan(0);
    expect(peito.every((e) => e.group === 'peito')).toBe(true);
    const safe = searchExercises({
      query: '',
      group: null,
      hideHighKnee: true,
    });
    expect(safe.some((e) => e.knee === 'alto')).toBe(false);
    const withAccent = searchExercises({
      query: 'tríceps',
      group: null,
      hideHighKnee: false,
    });
    const without = searchExercises({
      query: 'triceps',
      group: null,
      hideHighKnee: false,
    });
    expect(without.map((e) => e.id)).toEqual(withAccent.map((e) => e.id));
  });
});
