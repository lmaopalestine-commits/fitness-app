import { describe, it, expect } from 'vitest';
import { LIBRARY_PLANS, buildLibraryPlan } from './library';
import { LIBRARY } from './generator';
import type { Profile } from './types';

const profile = { weightKg: 80, experience: 'new' } as Profile;

describe('plan library', () => {
  it('every exercise exists in the exercise library', () => {
    const names = new Set(LIBRARY.map((l) => l.name));
    for (const p of LIBRARY_PLANS) for (const d of p.days) for (const l of d.lines) expect(names.has(l[0]), `${p.id}: ${l[0]}`).toBe(true);
  });
  it('builds a schedule with the right number of workouts and walks', () => {
    for (const lp of LIBRARY_PLANS) {
      const plan = buildLibraryPlan(lp, profile);
      const slots = plan.schedule.flat();
      const walkId = plan.days.find((d) => d.kind === 'walk')?.id;
      expect(slots.filter((id) => id !== walkId)).toHaveLength(lp.slots.length);
      expect(slots.filter((id) => id === walkId)).toHaveLength(lp.walks.count);
    }
  });
  it('5x5 reuses workout A on two days', () => {
    const plan = buildLibraryPlan(LIBRARY_PLANS.find((p) => p.id === '5x5')!, profile);
    expect(plan.days.filter((d) => d.kind !== 'walk')).toHaveLength(2);
    expect(plan.schedule[0]).toEqual(plan.schedule[4]);
  });
  it('timed lines become seconds', () => {
    const plan = buildLibraryPlan(LIBRARY_PLANS[0], profile);
    const plank = plan.days[0].exercises.find((e) => e.name === 'Plank')!;
    expect(plank.seconds).toBe(45);
    expect(plank.reps).toBeNull();
  });
});
