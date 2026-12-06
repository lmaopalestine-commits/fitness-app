import type { DayKind, Goal, Plan, PlanDay, PlanExercise } from './types';
import { uid } from './templates';

export type Equipment = 'gym' | 'dumbbells' | 'park' | 'none';
export type Experience = 'new' | 'some' | 'experienced';
export type Pattern = 'squat' | 'hinge' | 'lunge' | 'lateral' | 'balance' | 'hpush' | 'vpush' | 'hpull' | 'vpull' | 'core' | 'biceps' | 'triceps' | 'shoulders' | 'calves';
type Tool = 'barbell' | 'dumbbell' | 'machine' | 'cable' | 'bar' | 'none';

export interface LibEx {
  name: string; pattern: Pattern; tool: Tool;
  compound: boolean;
  /** starting weight as a fraction of bodyweight for someone new to lifting (per dumbbell for dumbbells) */
  bw?: number;
  timed?: boolean;
  inc?: number;
}

export const LIBRARY: LibEx[] = [
  // squat
  { name: 'Back squat', pattern: 'squat', tool: 'barbell', compound: true, bw: 0.5 },
  { name: 'Leg press', pattern: 'squat', tool: 'machine', compound: true, bw: 1.0, inc: 5 },
  { name: 'Goblet squat', pattern: 'squat', tool: 'dumbbell', compound: true, bw: 0.2, inc: 2 },
  { name: 'Bodyweight squats', pattern: 'squat', tool: 'none', compound: true },
  { name: 'Jump squats', pattern: 'squat', tool: 'none', compound: true },
  // hinge
  { name: 'Deadlift', pattern: 'hinge', tool: 'barbell', compound: true, bw: 0.6 },
  { name: 'Romanian deadlift', pattern: 'hinge', tool: 'barbell', compound: true, bw: 0.45 },
  { name: 'Dumbbell Romanian deadlift', pattern: 'hinge', tool: 'dumbbell', compound: true, bw: 0.15, inc: 2 },
  { name: 'Hip thrust', pattern: 'hinge', tool: 'barbell', compound: true, bw: 0.5 },
  { name: 'Glute bridge', pattern: 'hinge', tool: 'none', compound: false },
  { name: 'Single-leg glute bridge', pattern: 'hinge', tool: 'none', compound: false },
  // lunge
  { name: 'Walking lunges', pattern: 'lunge', tool: 'dumbbell', compound: true, bw: 0.1, inc: 2 },
  { name: 'Bulgarian split squat', pattern: 'lunge', tool: 'dumbbell', compound: true, bw: 0.08, inc: 2 },
  { name: 'Lunges', pattern: 'lunge', tool: 'none', compound: true },
  { name: 'Step-ups', pattern: 'lunge', tool: 'none', compound: true },
  // horizontal push
  { name: 'Bench press', pattern: 'hpush', tool: 'barbell', compound: true, bw: 0.4 },
  { name: 'Dumbbell bench press', pattern: 'hpush', tool: 'dumbbell', compound: true, bw: 0.15, inc: 2 },
  { name: 'Incline dumbbell press', pattern: 'hpush', tool: 'dumbbell', compound: true, bw: 0.12, inc: 2 },
  { name: 'Chest press machine', pattern: 'hpush', tool: 'machine', compound: true, bw: 0.4 },
  { name: 'Push-ups', pattern: 'hpush', tool: 'none', compound: true },
  { name: 'Dips', pattern: 'hpush', tool: 'bar', compound: true },
  // vertical push
  { name: 'Overhead press', pattern: 'vpush', tool: 'barbell', compound: true, bw: 0.25, inc: 1.25 },
  { name: 'Dumbbell shoulder press', pattern: 'vpush', tool: 'dumbbell', compound: true, bw: 0.1, inc: 2 },
  { name: 'Pike push-ups', pattern: 'vpush', tool: 'none', compound: true },
  // horizontal pull
  { name: 'Barbell row', pattern: 'hpull', tool: 'barbell', compound: true, bw: 0.35 },
  { name: 'One-arm dumbbell row', pattern: 'hpull', tool: 'dumbbell', compound: true, bw: 0.15, inc: 2 },
  { name: 'Seated cable row', pattern: 'hpull', tool: 'cable', compound: true, bw: 0.4 },
  { name: 'Inverted rows', pattern: 'hpull', tool: 'bar', compound: true },
  // vertical pull
  { name: 'Pull-ups', pattern: 'vpull', tool: 'bar', compound: true },
  { name: 'Chin-ups', pattern: 'vpull', tool: 'bar', compound: true },
  { name: 'Lat pulldown', pattern: 'vpull', tool: 'cable', compound: true, bw: 0.45 },
  { name: 'Dumbbell pullover', pattern: 'vpull', tool: 'dumbbell', compound: false, bw: 0.12, inc: 2 },
  { name: 'Superman pulls', pattern: 'vpull', tool: 'none', compound: false },
  // core
  { name: 'Plank', pattern: 'core', tool: 'none', compound: false, timed: true },
  { name: 'Side plank', pattern: 'core', tool: 'none', compound: false, timed: true },
  { name: 'Hanging knee raises', pattern: 'core', tool: 'bar', compound: false },
  { name: 'Dead bug', pattern: 'core', tool: 'none', compound: false },
  { name: 'Cable crunch', pattern: 'core', tool: 'cable', compound: false, bw: 0.3 },
  // arms, shoulders, calves
  { name: 'Dumbbell curl', pattern: 'biceps', tool: 'dumbbell', compound: false, bw: 0.1, inc: 1 },
  { name: 'Barbell curl', pattern: 'biceps', tool: 'barbell', compound: false, bw: 0.25, inc: 1.25 },
  { name: 'Chin-up hold', pattern: 'biceps', tool: 'bar', compound: false, timed: true },
  { name: 'Triceps pushdown', pattern: 'triceps', tool: 'cable', compound: false, bw: 0.25 },
  { name: 'Overhead dumbbell extension', pattern: 'triceps', tool: 'dumbbell', compound: false, bw: 0.12, inc: 2 },
  { name: 'Diamond push-ups', pattern: 'triceps', tool: 'none', compound: false },
  { name: 'Lateral raise', pattern: 'shoulders', tool: 'dumbbell', compound: false, bw: 0.06, inc: 1 },
  { name: 'Face pull', pattern: 'shoulders', tool: 'cable', compound: false, bw: 0.2 },
  { name: 'Standing calf raise', pattern: 'calves', tool: 'machine', compound: false, bw: 0.6, inc: 5 },
  { name: 'Single-leg calf raise', pattern: 'calves', tool: 'none', compound: false },
  // ski prep: side-to-side, balance, long holds
  { name: 'Wall sit', pattern: 'squat', tool: 'none', compound: false, timed: true },
  { name: 'Skater jumps', pattern: 'lateral', tool: 'none', compound: true },
  { name: 'Lateral lunges', pattern: 'lateral', tool: 'none', compound: true },
  { name: 'Dumbbell lateral lunge', pattern: 'lateral', tool: 'dumbbell', compound: true, bw: 0.1, inc: 2 },
  { name: 'Cossack squat', pattern: 'lateral', tool: 'none', compound: true },
  { name: 'Single-leg Romanian deadlift', pattern: 'balance', tool: 'dumbbell', compound: true, bw: 0.12, inc: 2 },
  { name: 'Single-leg balance reach', pattern: 'balance', tool: 'none', compound: false },
  { name: 'Box jumps', pattern: 'squat', tool: 'machine', compound: true },
  { name: 'Pallof press', pattern: 'core', tool: 'cable', compound: false, bw: 0.12, inc: 2.5 },
];

const TOOLS: Record<Equipment, Tool[]> = {
  gym: ['barbell', 'dumbbell', 'machine', 'cable', 'bar', 'none'],
  dumbbells: ['dumbbell', 'none'],
  park: ['bar', 'none'],
  none: ['none'],
};
/** Preference order of tools: heavier, more loadable first */
const TOOL_RANK: Tool[] = ['barbell', 'machine', 'cable', 'dumbbell', 'bar', 'none'];

export const PATTERN_LABEL: Record<Pattern, string> = {
  squat: 'Legs (squat)', hinge: 'Hips and back', lunge: 'Legs (single-leg)', hpush: 'Chest', vpush: 'Shoulders (press)',
  hpull: 'Back (row)', lateral: 'Legs (side-to-side)', balance: 'Balance', vpull: 'Back (pull-down)', core: 'Core', biceps: 'Biceps', triceps: 'Triceps', shoulders: 'Shoulders', calves: 'Calves',
};

export function available(equipment: Equipment, pattern?: Pattern): LibEx[] {
  return LIBRARY.filter((e) => TOOLS[equipment].includes(e.tool) && (!pattern || e.pattern === pattern))
    .sort((a, b) => TOOL_RANK.indexOf(a.tool) - TOOL_RANK.indexOf(b.tool));
}
export function findLib(name: string) { return LIBRARY.find((e) => e.name.toLowerCase() === name.toLowerCase()); }

/** Alternatives that train the same thing, filtered by equipment when known. */
export function alternatives(name: string, equipment: Equipment = 'gym'): LibEx[] {
  const lib = findLib(name);
  if (!lib) return [];
  return available(equipment, lib.pattern).filter((e) => e.name !== lib.name);
}

export interface GenOptions {
  goal: Goal;
  daysPerWeek: number;      // 1–6 strength days
  minutes: number;          // 30 | 45 | 60 | 75
  equipment: Equipment;
  experience: Experience;
  walksPerWeek: number;     // 0–5
  weightKg: number;
  seed?: number;
}

type Slot = Pattern | `=${string}`;
const DAY_TEMPLATES: Record<string, { name: string; patterns: Slot[] }> = {
  fullA: { name: 'Full body A', patterns: ['squat', 'hpush', 'hpull', 'hinge', 'core', 'shoulders', 'biceps'] },
  fullB: { name: 'Full body B', patterns: ['hinge', 'vpush', 'vpull', 'lunge', 'core', 'triceps', 'calves'] },
  fullC: { name: 'Full body C', patterns: ['squat', 'hpush', 'vpull', 'lunge', 'core', 'biceps', 'shoulders'] },
  upper: { name: 'Upper body', patterns: ['hpush', 'hpull', 'vpush', 'vpull', 'triceps', 'biceps', 'shoulders'] },
  lower: { name: 'Lower body', patterns: ['squat', 'hinge', 'lunge', 'core', 'calves', 'squat', 'core'] },
  push: { name: 'Push', patterns: ['hpush', 'vpush', 'hpush', 'triceps', 'shoulders', 'triceps', 'core'] },
  pull: { name: 'Pull', patterns: ['vpull', 'hpull', 'hpull', 'biceps', 'shoulders', 'biceps', 'core'] },
  legs: { name: 'Legs', patterns: ['squat', 'hinge', 'lunge', 'calves', 'core', 'squat', 'core'] },
  // ski prep: leg strength, then side-to-side power and balance, then a full-body day
  skiA: { name: 'Ski strength', patterns: ['squat', 'hinge', 'lunge', '=Wall sit', 'core', 'hpull', 'calves'] },
  skiB: { name: 'Ski power & balance', patterns: ['=Skater jumps', '=Box jumps|Jump squats', 'balance', 'lateral', '=Side plank', 'core', 'calves'] },
  skiC: { name: 'Ski full body', patterns: ['squat', 'hpush', 'vpull', 'lateral', '=Wall sit', 'core', 'hpull'] },
};
const SKI_SPLITS: Record<number, string[]> = {
  1: ['skiA'], 2: ['skiA', 'skiB'], 3: ['skiA', 'skiB', 'skiC'], 4: ['skiA', 'skiB', 'skiC', 'skiB'],
  5: ['skiA', 'skiB', 'skiC', 'skiA', 'skiB'], 6: ['skiA', 'skiB', 'skiC', 'skiA', 'skiB', 'skiC'],
};
const SPLITS: Record<number, string[]> = {
  1: ['fullA'], 2: ['fullA', 'fullB'], 3: ['fullA', 'fullB', 'fullC'],
  4: ['upper', 'lower', 'upper', 'lower'], 5: ['upper', 'lower', 'push', 'pull', 'legs'], 6: ['push', 'pull', 'legs', 'push', 'pull', 'legs'],
};
/** Ski moves only show up in ski plans (or when picked by hand). */
const SKI_ONLY = new Set(['Skater jumps', 'Cossack squat', 'Single-leg balance reach']);
const POWER = new Set(['Skater jumps', 'Box jumps', 'Jump squats']);
/** Only placed by name in a day template, never picked for a pattern slot. */
const FIXED_ONLY = new Set(['Wall sit', 'Box jumps']);
const SLOTS: Record<number, number[]> = { 1: [0], 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 4, 5], 6: [0, 1, 2, 3, 4, 5] };
export const SPLIT_NAME: Record<number, string> = { 1: 'Full body', 2: 'Full body', 3: 'Full body', 4: 'Upper / lower', 5: 'Upper / lower + push / pull / legs', 6: 'Push / pull / legs' };

function rand(seed: number) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32); }
const round = (kg: number, step: number) => Math.max(step, Math.round(kg / step) * step);

function prescription(lib: LibEx, o: GenOptions): Omit<PlanExercise, 'id' | 'name'> {
  const exp = o.experience;
  const heavyCompound = lib.compound && lib.tool !== 'none' && lib.tool !== 'bar';
  let sets = 3;
  if (exp !== 'new' && heavyCompound) sets = 4;
  let reps: number;
  if (o.goal === 'muscle') reps = heavyCompound ? 8 : 12;
  else if (o.goal === 'fitter' || o.goal === 'ski') reps = heavyCompound ? 10 : 12;
  else reps = heavyCompound ? 12 : 15;
  let rest = heavyCompound ? (o.goal === 'muscle' ? 120 : 90) : (o.goal === 'fat' ? 45 : 60);
  if (lib.tool === 'none' || lib.tool === 'bar') {
    // bodyweight: reps by difficulty
    const base: Record<string, number> = { 'Skater jumps': 10, 'Lateral lunges': 8, 'Cossack squat': 6, 'Single-leg balance reach': 8, 'Pull-ups': 5, 'Chin-ups': 6, 'Dips': 8, 'Inverted rows': 10, 'Push-ups': 12, 'Pike push-ups': 8, 'Diamond push-ups': 8, 'Hanging knee raises': 10, 'Jump squats': 12 };
    reps = Math.round((base[lib.name] ?? 15) * (exp === 'new' ? 1 : exp === 'some' ? 1.4 : 1.8));
    rest = Math.min(rest, 90);
  }
  // ski: quads have to hold a crouch for minutes, so holds run longer
  const seconds = lib.timed ? (exp === 'new' ? 30 : exp === 'some' ? 45 : 60) + (o.goal === 'ski' && lib.name === 'Wall sit' ? 15 : 0) : null;
  if (lib.name === 'Box jumps') { reps = exp === 'new' ? 5 : 6; rest = 90; }
  const inc = lib.inc ?? 2.5;
  const mult = exp === 'new' ? 1 : exp === 'some' ? 1.4 : 1.8;
  const weightKg = lib.bw != null && lib.name !== 'Box jumps' ? round(lib.bw * o.weightKg * mult * (o.goal === 'muscle' ? 1 : 0.85), inc >= 2.5 ? 2.5 : inc) : null;
  return { sets, reps: lib.timed ? null : reps, seconds, weightKg, restSec: rest, incrementKg: inc };
}

export function exerciseFor(lib: LibEx, o: GenOptions): PlanExercise {
  return { id: uid(), name: lib.name, ...prescription(lib, o) };
}

function exercisesPerSession(minutes: number) {
  return minutes <= 30 ? 4 : minutes <= 45 ? 5 : minutes <= 60 ? 6 : 7;
}

/** Build a full weekly program from a few answers. Deterministic for a given seed. */
export function generatePlan(o: GenOptions): Plan {
  const r = rand(o.seed ?? 1);
  const days = Math.max(1, Math.min(6, o.daysPerWeek));
  const split = o.goal === 'ski' ? SKI_SPLITS[days] : SPLITS[days];
  const perDay = exercisesPerSession(o.minutes);
  const kind: DayKind = o.equipment === 'park' || o.equipment === 'none' ? 'bodyweight' : 'strength';
  const usage = new Map<string, number>(); // spread variants across days
  const planDays: PlanDay[] = split.map((key, i) => {
    const t = DAY_TEMPLATES[key];
    const chosen: LibEx[] = [];
    for (const slot of t.patterns) {
      if (chosen.length >= perDay) break;
      if (slot.startsWith('=')) {
        // "=A|B": the first named exercise your equipment allows
        const fixed = slot.slice(1).split('|').map((n) => findLib(n)!).find((f) => TOOLS[o.equipment].includes(f.tool) && !chosen.includes(f));
        if (fixed) { chosen.push(fixed); usage.set(fixed.name, (usage.get(fixed.name) ?? 0) + 1); continue; }
      }
      const pat = (slot.startsWith('=') ? findLib(slot.slice(1).split('|')[0])!.pattern : slot) as Pattern;
      const opts = available(o.equipment, pat).filter((e) => !chosen.includes(e) && !FIXED_ONLY.has(e.name) && (o.goal === 'ski' || !SKI_ONLY.has(e.name)));
      if (!opts.length) continue;
      // prefer the least-used option, then the most loadable, with a little randomness
      const scored = opts.map((e, idx) => ({ e, s: (usage.get(e.name) ?? 0) * 3 + idx * 0.6 + r() * 1.2 }));
      scored.sort((a, b) => a.s - b.s);
      const pick = scored[0].e;
      usage.set(pick.name, (usage.get(pick.name) ?? 0) + 1);
      chosen.push(pick);
    }
    // compounds first, core last
    chosen.sort((a, b) => Number(b.compound) - Number(a.compound) || Number(a.pattern === 'core') - Number(b.pattern === 'core'));
    const letter = split.length > 1 && split.filter((k) => k === key).length > 1 ? ` ${split.slice(0, i + 1).filter((k) => k === key).length === 1 ? 'A' : 'B'}` : '';
    const name = key.startsWith('full') ? t.name : `${t.name}${letter}`;
    // power moves go first while fresh
    if (o.goal === 'ski') chosen.sort((a, b) => Number(POWER.has(b.name)) - Number(POWER.has(a.name)));
    return { id: uid(), name, kind, exercises: chosen.map((e) => exerciseFor(e, o)), walkMinutes: null };
  });
  const walkMin = o.goal === 'fat' || o.goal === 'ski' ? 40 : 30;
  const walk: PlanDay = { id: uid(), name: o.goal === 'ski' ? 'Cardio (walk, jog or bike)' : 'Walk', kind: 'walk', exercises: [], walkMinutes: walkMin };
  const schedule: string[][] = Array.from({ length: 7 }, () => []);
  SLOTS[days].forEach((wd, i) => schedule[wd].push(planDays[i].id));
  let w = Math.max(0, Math.min(7, o.walksPerWeek));
  for (const wd of [1, 3, 5, 6, 0, 2, 4]) { if (w <= 0) break; if (schedule[wd].length === 0) { schedule[wd].push(walk.id); w--; } }
  for (const wd of [5, 6, 1, 3, 0, 2, 4]) { if (w <= 0) break; if (!schedule[wd].includes(walk.id)) { schedule[wd].push(walk.id); w--; } }
  const used = o.walksPerWeek > 0;
  return { days: used ? [...planDays, walk] : planDays, schedule, autoProgress: true, startedAt: new Date().toISOString() };
}

/** Patterns a day is missing, for "suggested exercises" when adding. */
export function suggestionsForDay(day: PlanDay, equipment: Equipment): LibEx[] {
  const have = new Set(day.exercises.map((e) => findLib(e.name)?.pattern).filter(Boolean));
  const UPPER: Pattern[] = ['hpush', 'hpull', 'vpush', 'vpull', 'shoulders', 'biceps', 'triceps'];
  const LOWER: Pattern[] = ['squat', 'hinge', 'lunge', 'calves'];
  const up = [...have].filter((p) => UPPER.includes(p as Pattern)).length;
  const low = [...have].filter((p) => LOWER.includes(p as Pattern)).length;
  const order: Pattern[] = up >= 3 && low === 0 ? [...UPPER, 'core']
    : low >= 2 && up === 0 ? [...LOWER, 'core']
    : ['squat', 'hinge', 'hpush', 'hpull', 'vpush', 'vpull', 'lunge', 'core', 'shoulders', 'biceps', 'triceps', 'calves'];
  const out: LibEx[] = [];
  for (const p of order) {
    if (have.has(p)) continue;
    const e = available(equipment, p).find((x) => !day.exercises.some((d) => d.name === x.name));
    if (e) out.push(e);
    if (out.length >= 6) break;
  }
  return out;
}
