import type { DayKind, Plan, PlanDay, PlanExercise } from './types';

export const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36));

type ExDef = { name: string; reps?: number; seconds?: number; kg?: number | null; sets?: number; rest?: number; inc?: number; equip: 'gym' | 'none' | 'bar' };
export const EXERCISES: ExDef[] = [
  { name: 'Squat', reps: 5, kg: 60, rest: 150, inc: 2.5, equip: 'gym' },
  { name: 'Bench press', reps: 8, kg: 50, rest: 120, inc: 2.5, equip: 'gym' },
  { name: 'Deadlift', reps: 5, kg: 80, rest: 180, inc: 2.5, equip: 'gym' },
  { name: 'Overhead press', reps: 8, kg: 30, rest: 120, inc: 1.25, equip: 'gym' },
  { name: 'Barbell row', reps: 8, kg: 40, rest: 120, inc: 2.5, equip: 'gym' },
  { name: 'Romanian deadlift', reps: 8, kg: 50, rest: 120, inc: 2.5, equip: 'gym' },
  { name: 'Lat pulldown', reps: 10, kg: 40, rest: 90, inc: 2.5, equip: 'gym' },
  { name: 'Leg press', reps: 10, kg: 100, rest: 120, inc: 5, equip: 'gym' },
  { name: 'Dumbbell curl', reps: 10, kg: 10, rest: 60, inc: 1, equip: 'gym' },
  { name: 'Triceps pushdown', reps: 12, kg: 20, rest: 60, inc: 2.5, equip: 'gym' },
  { name: 'Pull-ups', reps: 8, kg: null, rest: 90, equip: 'bar' },
  { name: 'Chin-ups', reps: 8, kg: null, rest: 90, equip: 'bar' },
  { name: 'Dips', reps: 10, kg: null, rest: 90, equip: 'bar' },
  { name: 'Hanging knee raises', reps: 12, kg: null, rest: 60, equip: 'bar' },
  { name: 'Push-ups', reps: 15, kg: null, rest: 60, equip: 'none' },
  { name: 'Bodyweight squats', reps: 20, kg: null, rest: 60, equip: 'none' },
  { name: 'Lunges', reps: 12, kg: null, rest: 60, equip: 'none' },
  { name: 'Burpees', reps: 10, kg: null, rest: 60, equip: 'none' },
  { name: 'Pike push-ups', reps: 10, kg: null, rest: 60, equip: 'none' },
  { name: 'Glute bridge', reps: 15, kg: null, rest: 45, equip: 'none' },
  { name: 'Plank', seconds: 45, kg: null, rest: 60, equip: 'none' },
  { name: 'Side plank', seconds: 30, kg: null, rest: 45, equip: 'none' },
];

export function makeExercise(name: string): PlanExercise {
  const d = EXERCISES.find((e) => e.name === name);
  return {
    id: uid(), name, sets: d?.sets ?? 3,
    reps: d?.seconds ? null : d?.reps ?? 10,
    seconds: d?.seconds ?? null,
    weightKg: d?.kg ?? null,
    restSec: d?.rest ?? 90,
    incrementKg: d?.inc ?? 2.5,
  };
}
export function makeDay(name: string, kind: DayKind, exercises: string[] = [], walkMinutes: number | null = null): PlanDay {
  return { id: uid(), name, kind, exercises: exercises.map(makeExercise), walkMinutes: kind === 'walk' ? walkMinutes ?? 30 : null };
}
function plan(days: PlanDay[], schedule: (number | null)[][]): Plan {
  return {
    days, autoProgress: true, startedAt: new Date().toISOString(),
    schedule: schedule.map((idxs) => idxs.filter((i): i is number => i != null).map((i) => days[i].id)),
  };
}

export const TEMPLATES: { id: string; name: string; desc: string; build: () => Plan }[] = [
  {
    id: 'fullbody', name: '3-day full body', desc: 'Gym Mon, Wed, Fri plus two walks.',
    build: () => {
      const d = [
        makeDay('Day A · Full body', 'strength', ['Squat', 'Bench press', 'Barbell row', 'Plank']),
        makeDay('Day B · Full body', 'strength', ['Squat', 'Pull-ups', 'Overhead press', 'Plank']),
        makeDay('Day C · Full body', 'strength', ['Deadlift', 'Bench press', 'Lat pulldown', 'Hanging knee raises']),
        makeDay('Walk', 'walk', [], 30),
      ];
      return plan(d, [[0], [3], [1], [3], [2], [], []]);
    },
  },
  {
    id: 'upperlower', name: 'Upper / lower', desc: '4 gym days, alternating upper and lower body.',
    build: () => {
      const d = [
        makeDay('Upper', 'strength', ['Bench press', 'Barbell row', 'Overhead press', 'Lat pulldown', 'Dumbbell curl']),
        makeDay('Lower', 'strength', ['Squat', 'Romanian deadlift', 'Leg press', 'Plank']),
        makeDay('Walk', 'walk', [], 30),
      ];
      return plan(d, [[0], [1], [2], [0], [1], [2], []]);
    },
  },
  {
    id: 'outdoor', name: 'Outdoor bodyweight', desc: '3 park workouts with a pull-up bar, plus walks.',
    build: () => {
      const d = [
        makeDay('Park A', 'bodyweight', ['Pull-ups', 'Push-ups', 'Bodyweight squats', 'Plank']),
        makeDay('Park B', 'bodyweight', ['Chin-ups', 'Dips', 'Lunges', 'Hanging knee raises']),
        makeDay('Walk', 'walk', [], 40),
      ];
      return plan(d, [[0], [2], [1], [2], [0], [], []]);
    },
  },
];

/** "Build from scratch": a suggested starting plan from days per week and equipment. */
export function suggestPlan(daysPerWeek: number, equipment: 'gym' | 'outdoor', walksPerWeek: number): Plan {
  const gym = [
    ['Squat', 'Bench press', 'Barbell row', 'Plank'],
    ['Deadlift', 'Overhead press', 'Pull-ups', 'Hanging knee raises'],
    ['Leg press', 'Bench press', 'Lat pulldown', 'Dumbbell curl'],
    ['Romanian deadlift', 'Overhead press', 'Barbell row', 'Triceps pushdown'],
    ['Squat', 'Dips', 'Chin-ups', 'Side plank'],
  ];
  const park = [
    ['Pull-ups', 'Push-ups', 'Bodyweight squats', 'Plank'],
    ['Chin-ups', 'Dips', 'Lunges', 'Hanging knee raises'],
    ['Pull-ups', 'Pike push-ups', 'Glute bridge', 'Side plank'],
    ['Chin-ups', 'Push-ups', 'Burpees', 'Plank'],
    ['Pull-ups', 'Dips', 'Lunges', 'Glute bridge'],
  ];
  const src = equipment === 'gym' ? gym : park;
  const n = Math.max(1, Math.min(5, daysPerWeek));
  const days = src.slice(0, n).map((ex, i) => makeDay(`Day ${String.fromCharCode(65 + i)}`, equipment === 'gym' ? 'strength' : 'bodyweight', ex));
  const walk = makeDay('Walk', 'walk', [], 30);
  const all = walksPerWeek > 0 ? [...days, walk] : days;
  // spread workout days, then put walks on free days
  const slots: Record<number, number[]> = { 1: [0], 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 3, 4] };
  const schedule: string[][] = Array.from({ length: 7 }, () => []);
  slots[n].forEach((wd, i) => schedule[wd].push(days[i].id));
  let w = walksPerWeek;
  for (const wd of [1, 3, 5, 6, 0, 2, 4]) { if (w <= 0) break; if (schedule[wd].length === 0) { schedule[wd].push(walk.id); w--; } }
  for (const wd of [5, 6, 1, 3]) { if (w <= 0) break; if (!schedule[wd].includes(walk.id)) { schedule[wd].push(walk.id); w--; } }
  return { days: all, schedule, autoProgress: true, startedAt: new Date().toISOString() };
}

export function emptyPlan(): Plan {
  return { days: [], schedule: Array.from({ length: 7 }, () => []), autoProgress: true, startedAt: new Date().toISOString() };
}
