import { describe, it, expect } from 'vitest';
import { alternatives, generatePlan, suggestionsForDay, LIBRARY } from './generator';

const base = { goal: 'muscle' as const, daysPerWeek: 3, minutes: 60, equipment: 'gym' as const, experience: 'new' as const, walksPerWeek: 2, weightKg: 80, seed: 7 };

describe('generatePlan', () => {
  it('makes the right number of days, scheduled on spread-out weekdays', () => {
    const p = generatePlan(base);
    expect(p.days.filter((d) => d.kind !== 'walk')).toHaveLength(3);
    const workoutDays = p.schedule.map((ids, i) => (ids.some((id) => p.days.find((d) => d.id === id)?.kind !== 'walk') ? i : -1)).filter((i) => i >= 0);
    expect(workoutDays).toEqual([0, 2, 4]);
    expect(p.schedule.flat().filter((id) => p.days.find((d) => d.id === id)?.kind === 'walk')).toHaveLength(2);
  });
  it('session length sets the exercise count', () => {
    expect(generatePlan({ ...base, minutes: 30 }).days[0].exercises).toHaveLength(4);
    expect(generatePlan({ ...base, minutes: 75 }).days[0].exercises).toHaveLength(7);
  });
  it('respects equipment', () => {
    for (const eq of ['park', 'none', 'dumbbells'] as const) {
      const p = generatePlan({ ...base, equipment: eq, daysPerWeek: 4 });
      const tools = new Set(p.days.flatMap((d) => d.exercises.map((e) => LIBRARY.find((l) => l.name === e.name)!.tool)));
      const allowed = { park: ['bar', 'none'], none: ['none'], dumbbells: ['dumbbell', 'none'] }[eq];
      for (const t of tools) expect(allowed).toContain(t);
    }
  });
  it('uses upper/lower for 4 days and PPL for 6', () => {
    expect(generatePlan({ ...base, daysPerWeek: 4 }).days.map((d) => d.name).slice(0, 2)).toEqual(['Upper body A', 'Lower body A']);
    expect(generatePlan({ ...base, daysPerWeek: 6 }).days[0].name).toBe('Push A');
  });
  it('starting weights scale with bodyweight and experience', () => {
    const a = generatePlan(base).days[0].exercises.find((e) => e.name === 'Back squat');
    const b = generatePlan({ ...base, experience: 'experienced' }).days[0].exercises.find((e) => e.name === 'Back squat');
    expect(a?.weightKg).toBe(40);
    expect(b!.weightKg!).toBeGreaterThan(a!.weightKg!);
  });
  it('varies exercises across days', () => {
    const p = generatePlan(base);
    const names = p.days.flatMap((d) => d.exercises.map((e) => e.name));
    expect(new Set(names).size).toBeGreaterThan(names.length * 0.6);
  });
  it('every day has at least one compound first', () => {
    for (const d of generatePlan({ ...base, daysPerWeek: 5 }).days.filter((x) => x.kind !== 'walk')) {
      expect(LIBRARY.find((l) => l.name === d.exercises[0].name)!.compound).toBe(true);
    }
  });
});

describe('swaps and suggestions', () => {
  it('alternatives keep the same movement and equipment', () => {
    const alts = alternatives('Bench press', 'dumbbells').map((a) => a.name);
    expect(alts).toContain('Dumbbell bench press');
    expect(alts).not.toContain('Bench press');
    expect(alts).not.toContain('Chest press machine');
  });
  it('suggests what a day is missing', () => {
    const p = generatePlan({ ...base, minutes: 30 });
    const s = suggestionsForDay(p.days[0], 'gym');
    const have = p.days[0].exercises.map((e) => e.name);
    expect(s.length).toBeGreaterThan(0);
    for (const x of s) expect(have).not.toContain(x.name);
  });
});

describe('day themes', () => {
  it('upper days get upper-body suggestions', () => {
    const p = generatePlan({ ...base, daysPerWeek: 4, minutes: 30 });
    const s = suggestionsForDay(p.days[0], 'gym');
    for (const x of s) expect(['hpush', 'hpull', 'vpush', 'vpull', 'shoulders', 'biceps', 'triceps', 'core']).toContain(x.pattern);
  });
  it('lower days do not repeat a hinge', () => {
    const p = generatePlan({ ...base, daysPerWeek: 4 });
    const hinges = p.days[1].exercises.filter((e) => LIBRARY.find((l) => l.name === e.name)!.pattern === 'hinge');
    expect(hinges).toHaveLength(1);
  });
});

describe('ski prep goal', () => {
  const base = { goal: 'ski' as const, daysPerWeek: 3, minutes: 60, experience: 'new' as const, walksPerWeek: 3, weightKg: 80 };
  it('builds ski days with wall sits, jumps and balance work', () => {
    for (const equipment of ['gym', 'dumbbells', 'park', 'none'] as const) {
      const plan = generatePlan({ ...base, equipment, seed: 3 });
      const names = plan.days.flatMap((d) => d.exercises.map((e) => e.name));
      expect(names, equipment).toContain('Wall sit');
      expect(names, equipment).toContain('Skater jumps');
      expect(plan.days.map((d) => d.name)).toContain('Ski power & balance');
      expect(plan.days.find((d) => d.kind === 'walk')?.walkMinutes).toBe(40);
    }
  });
  it('keeps ski-only moves out of other goals', () => {
    const plan = generatePlan({ ...base, goal: 'muscle', equipment: 'gym', seed: 3 });
    const names = plan.days.flatMap((d) => d.exercises.map((e) => e.name));
    expect(names).not.toContain('Wall sit');
    expect(names).not.toContain('Box jumps');
  });
});
