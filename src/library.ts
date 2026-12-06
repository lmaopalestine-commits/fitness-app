import type { Plan, PlanDay, PlanExercise, Profile } from './types';
import { exerciseFor, findLib, type Equipment, type GenOptions } from './generator';
import { makeExercise, uid } from './templates';

/** [exercise name, sets, reps or "45s"] */
type Line = [string, number, number | string];
interface Def { name: string; lines: Line[] }
export interface LibraryPlan {
  id: string; name: string; desc: string;
  level: 'Beginner' | 'Intermediate' | 'Any';
  equipment: Equipment; minutes: number; goal: Profile['goal'];
  days: Def[];
  /** weekday slots (0 = Mon) for the workout days, in order */
  slots: number[];
  walks: { count: number; minutes: number; name?: string };
}

export const LIBRARY_PLANS: LibraryPlan[] = [
  {
    id: 'fb3', name: 'Full body 3-day', desc: 'The classic start: three full-body gym days with the big lifts.', level: 'Beginner', equipment: 'gym', minutes: 60, goal: 'muscle',
    slots: [0, 2, 4], walks: { count: 2, minutes: 30 },
    days: [
      { name: 'Full body A', lines: [['Back squat', 3, 8], ['Bench press', 3, 8], ['Seated cable row', 3, 10], ['Romanian deadlift', 3, 10], ['Plank', 3, '45s']] },
      { name: 'Full body B', lines: [['Deadlift', 3, 5], ['Overhead press', 3, 8], ['Lat pulldown', 3, 10], ['Walking lunges', 3, 10], ['Hanging knee raises', 3, 10]] },
      { name: 'Full body C', lines: [['Leg press', 3, 10], ['Incline dumbbell press', 3, 10], ['Barbell row', 3, 8], ['Hip thrust', 3, 10], ['Lateral raise', 3, 12]] },
    ],
  },
  {
    id: '5x5', name: 'Strength 5×5', desc: 'Two alternating workouts, five sets of five on the main lifts. Simple and proven for getting stronger.', level: 'Beginner', equipment: 'gym', minutes: 45, goal: 'muscle',
    slots: [0, 2, 4], walks: { count: 2, minutes: 30 },
    days: [
      { name: 'Workout A', lines: [['Back squat', 5, 5], ['Bench press', 5, 5], ['Barbell row', 5, 5]] },
      { name: 'Workout B', lines: [['Back squat', 5, 5], ['Overhead press', 5, 5], ['Deadlift', 1, 5]] },
      { name: 'Workout A', lines: [['Back squat', 5, 5], ['Bench press', 5, 5], ['Barbell row', 5, 5]] },
    ],
  },
  {
    id: 'ul4', name: 'Upper / lower 4-day', desc: 'Four gym days, upper and lower body twice a week. Great for building muscle.', level: 'Intermediate', equipment: 'gym', minutes: 60, goal: 'muscle',
    slots: [0, 1, 3, 4], walks: { count: 2, minutes: 30 },
    days: [
      { name: 'Upper A', lines: [['Bench press', 4, 6], ['Barbell row', 4, 8], ['Dumbbell shoulder press', 3, 10], ['Lat pulldown', 3, 10], ['Dumbbell curl', 3, 12], ['Triceps pushdown', 3, 12]] },
      { name: 'Lower A', lines: [['Back squat', 4, 6], ['Romanian deadlift', 3, 8], ['Walking lunges', 3, 10], ['Standing calf raise', 3, 12], ['Plank', 3, '60s']] },
      { name: 'Upper B', lines: [['Overhead press', 4, 6], ['Pull-ups', 4, 6], ['Incline dumbbell press', 3, 10], ['Seated cable row', 3, 10], ['Lateral raise', 3, 15], ['Face pull', 3, 15]] },
      { name: 'Lower B', lines: [['Deadlift', 3, 5], ['Leg press', 3, 10], ['Bulgarian split squat', 3, 10], ['Hip thrust', 3, 10], ['Hanging knee raises', 3, 12]] },
    ],
  },
  {
    id: 'ppl6', name: 'Push / pull / legs', desc: 'Six days, each muscle twice a week. For when you can train most days.', level: 'Intermediate', equipment: 'gym', minutes: 60, goal: 'muscle',
    slots: [0, 1, 2, 3, 4, 5], walks: { count: 1, minutes: 30 },
    days: [
      { name: 'Push A', lines: [['Bench press', 4, 6], ['Overhead press', 3, 8], ['Incline dumbbell press', 3, 10], ['Lateral raise', 3, 15], ['Triceps pushdown', 3, 12]] },
      { name: 'Pull A', lines: [['Deadlift', 3, 5], ['Pull-ups', 3, 8], ['Seated cable row', 3, 10], ['Face pull', 3, 15], ['Dumbbell curl', 3, 12]] },
      { name: 'Legs A', lines: [['Back squat', 4, 6], ['Romanian deadlift', 3, 10], ['Leg press', 3, 12], ['Standing calf raise', 4, 12], ['Plank', 3, '60s']] },
      { name: 'Push B', lines: [['Overhead press', 4, 6], ['Dumbbell bench press', 3, 10], ['Dips', 3, 10], ['Lateral raise', 3, 15], ['Overhead dumbbell extension', 3, 12]] },
      { name: 'Pull B', lines: [['Barbell row', 4, 8], ['Lat pulldown', 3, 10], ['One-arm dumbbell row', 3, 10], ['Face pull', 3, 15], ['Barbell curl', 3, 10]] },
      { name: 'Legs B', lines: [['Leg press', 4, 10], ['Hip thrust', 3, 10], ['Bulgarian split squat', 3, 10], ['Standing calf raise', 4, 15], ['Hanging knee raises', 3, 12]] },
    ],
  },
  {
    id: 'min2', name: 'Minimalist 2-day', desc: 'Short on time? Two 45-minute full-body sessions a week cover the basics.', level: 'Any', equipment: 'gym', minutes: 45, goal: 'fitter',
    slots: [0, 3], walks: { count: 3, minutes: 30 },
    days: [
      { name: 'Day 1', lines: [['Back squat', 3, 8], ['Bench press', 3, 8], ['Lat pulldown', 3, 10], ['Plank', 3, '45s']] },
      { name: 'Day 2', lines: [['Deadlift', 3, 5], ['Overhead press', 3, 8], ['Seated cable row', 3, 10], ['Walking lunges', 3, 10]] },
    ],
  },
  {
    id: 'db3', name: 'Home dumbbells 3-day', desc: 'Everything with a pair of adjustable dumbbells and the floor.', level: 'Beginner', equipment: 'dumbbells', minutes: 45, goal: 'muscle',
    slots: [0, 2, 4], walks: { count: 2, minutes: 30 },
    days: [
      { name: 'Home A', lines: [['Goblet squat', 3, 10], ['Dumbbell bench press', 3, 10], ['One-arm dumbbell row', 3, 10], ['Dumbbell Romanian deadlift', 3, 10], ['Plank', 3, '45s']] },
      { name: 'Home B', lines: [['Bulgarian split squat', 3, 10], ['Dumbbell shoulder press', 3, 10], ['Dumbbell pullover', 3, 12], ['Glute bridge', 3, 15], ['Dumbbell curl', 3, 12]] },
      { name: 'Home C', lines: [['Walking lunges', 3, 12], ['Push-ups', 3, 12], ['One-arm dumbbell row', 3, 12], ['Lateral raise', 3, 15], ['Overhead dumbbell extension', 3, 12]] },
    ],
  },
  {
    id: 'park3', name: 'Park calisthenics', desc: 'Pull-up bar and bodyweight only. Build real strength outdoors.', level: 'Beginner', equipment: 'park', minutes: 45, goal: 'muscle',
    slots: [0, 2, 4], walks: { count: 2, minutes: 30 },
    days: [
      { name: 'Park A', lines: [['Pull-ups', 4, 5], ['Push-ups', 4, 12], ['Bodyweight squats', 3, 20], ['Hanging knee raises', 3, 10], ['Plank', 3, '45s']] },
      { name: 'Park B', lines: [['Chin-ups', 4, 6], ['Dips', 4, 8], ['Lunges', 3, 12], ['Inverted rows', 3, 10], ['Side plank', 3, '30s']] },
      { name: 'Park C', lines: [['Pull-ups', 3, 6], ['Pike push-ups', 3, 8], ['Step-ups', 3, 12], ['Diamond push-ups', 3, 10], ['Single-leg glute bridge', 3, 12]] },
    ],
  },
  {
    id: 'none3', name: 'No-equipment fat burn', desc: 'Short bodyweight circuits plus daily walks. Anywhere, no gear.', level: 'Beginner', equipment: 'none', minutes: 30, goal: 'fat',
    slots: [0, 2, 4], walks: { count: 4, minutes: 40 },
    days: [
      { name: 'Circuit A', lines: [['Bodyweight squats', 3, 20], ['Push-ups', 3, 12], ['Lunges', 3, 12], ['Plank', 3, '45s']] },
      { name: 'Circuit B', lines: [['Jump squats', 3, 12], ['Pike push-ups', 3, 8], ['Glute bridge', 3, 15], ['Dead bug', 3, 12]] },
      { name: 'Circuit C', lines: [['Step-ups', 3, 12], ['Diamond push-ups', 3, 10], ['Single-leg glute bridge', 3, 10], ['Side plank', 3, '30s']] },
    ],
  },
  {
    id: 'ski3', name: 'Ski prep (gym)', desc: 'Get your legs ready for the slopes: strength, side-to-side power, balance and long holds, plus cardio.', level: 'Any', equipment: 'gym', minutes: 60, goal: 'ski',
    slots: [0, 2, 4], walks: { count: 3, minutes: 40, name: 'Cardio (walk, jog or bike)' },
    days: [
      { name: 'Ski strength', lines: [['Back squat', 4, 8], ['Romanian deadlift', 3, 10], ['Walking lunges', 3, 10], ['Wall sit', 3, '45s'], ['Seated cable row', 3, 10], ['Side plank', 3, '30s']] },
      { name: 'Ski power & balance', lines: [['Box jumps', 4, 5], ['Skater jumps', 3, 10], ['Single-leg Romanian deadlift', 3, 8], ['Dumbbell lateral lunge', 3, 8], ['Pallof press', 3, 10], ['Single-leg calf raise', 3, 12]] },
      { name: 'Ski full body', lines: [['Leg press', 3, 12], ['Bench press', 3, 8], ['Lat pulldown', 3, 10], ['Cossack squat', 3, 6], ['Wall sit', 3, '60s'], ['Dead bug', 3, 10]] },
    ],
  },
  {
    id: 'skihome', name: 'Ski prep (home or park)', desc: 'No gym needed. Jumps, lunges, balance and wall sits that build ski legs anywhere.', level: 'Any', equipment: 'none', minutes: 45, goal: 'ski',
    slots: [0, 2, 4], walks: { count: 3, minutes: 40, name: 'Cardio (walk, jog or bike)' },
    days: [
      { name: 'Ski legs', lines: [['Bodyweight squats', 4, 20], ['Lunges', 3, 12], ['Single-leg glute bridge', 3, 12], ['Wall sit', 3, '45s'], ['Side plank', 3, '30s']] },
      { name: 'Ski power & balance', lines: [['Jump squats', 4, 10], ['Skater jumps', 3, 12], ['Single-leg balance reach', 3, 8], ['Lateral lunges', 3, 10], ['Dead bug', 3, 12]] },
      { name: 'Ski endurance', lines: [['Step-ups', 3, 15], ['Cossack squat', 3, 6], ['Push-ups', 3, 12], ['Wall sit', 3, '60s'], ['Plank', 3, '45s']] },
    ],
  },
  {
    id: 'walk5', name: 'Walk-jog 5K builder', desc: 'Cardio first: five walk/jog sessions a week plus one short strength day.', level: 'Beginner', equipment: 'none', minutes: 30, goal: 'fitter',
    slots: [2], walks: { count: 5, minutes: 30, name: 'Walk / jog' },
    days: [
      { name: 'Strength', lines: [['Bodyweight squats', 3, 15], ['Push-ups', 3, 10], ['Glute bridge', 3, 15], ['Plank', 3, '30s']] },
    ],
  },
];

function lineToExercise(l: Line, o: GenOptions): PlanExercise {
  const [name, sets, rr] = l;
  const lib = findLib(name);
  const base = lib ? exerciseFor(lib, o) : makeExercise(name);
  const timed = typeof rr === 'string';
  return {
    ...base, id: uid(), name, sets,
    reps: timed ? null : (rr as number),
    seconds: timed ? parseInt(rr as string) : null,
    // heavier lifts for low reps: shave weight for 8-10, add for 5s
    weightKg: base.weightKg == null ? null : Math.max(base.incrementKg, Math.round((base.weightKg * (typeof rr === 'number' && rr <= 5 ? 1.15 : rr === 6 ? 1.08 : 1)) / 2.5) * 2.5),
  };
}

export function buildLibraryPlan(lp: LibraryPlan, profile: Profile): Plan {
  const o: GenOptions = { goal: lp.goal, daysPerWeek: lp.days.length, minutes: lp.minutes, equipment: lp.equipment, experience: profile.experience ?? 'new', walksPerWeek: lp.walks.count, weightKg: profile.weightKg };
  // identical day definitions (5x5 A/B/A) share one plan day
  const uniq = new Map<string, PlanDay>();
  const order: PlanDay[] = lp.days.map((d) => {
    const hit = uniq.get(d.name);
    if (hit) return hit;
    const day: PlanDay = { id: uid(), name: d.name, kind: lp.equipment === 'gym' || lp.equipment === 'dumbbells' ? 'strength' : 'bodyweight', exercises: d.lines.map((l) => lineToExercise(l, o)), walkMinutes: null };
    uniq.set(d.name, day);
    return day;
  });
  const schedule: string[][] = Array.from({ length: 7 }, () => []);
  lp.slots.forEach((wd, i) => schedule[wd].push(order[i].id));
  const days = [...uniq.values()];
  if (lp.walks.count > 0) {
    const walk: PlanDay = { id: uid(), name: lp.walks.name ?? 'Walk', kind: 'walk', exercises: [], walkMinutes: lp.walks.minutes };
    days.push(walk);
    let w = lp.walks.count;
    for (const wd of [1, 3, 5, 6, 0, 2, 4]) { if (w <= 0) break; if (schedule[wd].length === 0) { schedule[wd].push(walk.id); w--; } }
    for (const wd of [5, 6, 1, 3, 0, 2, 4]) { if (w <= 0) break; if (!schedule[wd].includes(walk.id)) { schedule[wd].push(walk.id); w--; } }
  }
  return { days, schedule, autoProgress: true, startedAt: new Date().toISOString() };
}
