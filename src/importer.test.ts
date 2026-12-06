import { describe, it, expect } from 'vitest';
import { normalizeName, parseExerciseLine, parsePlanText, parseWorkoutExport, parseStamp, workoutsToSessions, planFromWorkouts } from './importer';
import type { Profile } from './types';

const profile = { weightKg: 80, goal: 'muscle', experience: 'some', equipment: 'gym' } as Profile;

describe('exercise lines', () => {
  it('reads sets, reps and weight in many shapes', () => {
    expect(parseExerciseLine('Bench press 3x8 @ 80kg')).toMatchObject({ name: 'Bench press', sets: 3, reps: 8, weightKg: 80 });
    expect(parseExerciseLine('4 sets of 10 squats')).toMatchObject({ name: 'squats', sets: 4, reps: 10 });
    expect(parseExerciseLine('Lat pulldown: 3 x 8-12, 60 kg')).toMatchObject({ name: 'Lat pulldown', sets: 3, reps: 8, weightKg: 60 });
    expect(parseExerciseLine('Plank 3 x 45s')).toMatchObject({ name: 'Plank', sets: 3, seconds: 45, reps: null });
    expect(parseExerciseLine('Deadlift 5x5 225lbs')).toMatchObject({ sets: 5, reps: 5, weightKg: 102 });
    expect(parseExerciseLine('Pull-ups 4x6 BW')).toMatchObject({ name: 'Pull-ups', weightKg: null });
    expect(parseExerciseLine('Walk 30 min')).toMatchObject({ walkMin: 30 });
    expect(parseExerciseLine('12345')).toBeNull();
  });
  it('maps names to the library', () => {
    expect(normalizeName('Squat (Barbell)')).toBe('Back squat');
    expect(normalizeName('Bench Press (Dumbbell)')).toBe('Dumbbell bench press');
    expect(normalizeName('Lat Pulldown (Cable)')).toBe('Lat pulldown');
    expect(normalizeName('squats')).toBe('Back squat');
    expect(normalizeName('Pull Up')).toBe('Pull-ups');
    expect(normalizeName('Zercher carry')).toBe('Zercher carry');
  });
});

describe('pasted plan', () => {
  it('builds days with weekdays from headers', () => {
    const r = parsePlanText(`Monday - Push:
- Bench press 4x6 @ 80kg
- OHP 3x8 @ 45kg
- Lateral raise 3x15

Wednesday - Pull:
1. Pull ups 4x6
2. Barbell row 3x8 @ 70kg

Friday Legs
Squat 5x5 100kg
RDL 3x10 @ 80
Plank 3x60s

Sat: walk 45 min
some random note about form!!`, profile);
    expect(r.days).toBe(3);
    const names = r.plan.days.map((d) => d.name);
    expect(names).toEqual(['Push', 'Pull', 'Legs', 'Walk']);
    expect(r.plan.schedule[0]).toEqual([r.plan.days[0].id]);
    expect(r.plan.schedule[2]).toEqual([r.plan.days[1].id]);
    expect(r.plan.schedule[4]).toEqual([r.plan.days[2].id]);
    expect(r.plan.schedule[5]).toEqual([r.plan.days[3].id]);
    expect(r.plan.days[3].walkMinutes).toBe(45);
    const legs = r.plan.days[2].exercises;
    expect(legs.map((e) => e.name)).toEqual(['Back squat', 'Romanian deadlift', 'Plank']);
    expect(legs[0]).toMatchObject({ sets: 5, reps: 5, weightKg: 100 });
    expect(r.plan.days[0].exercises[1]).toMatchObject({ name: 'Overhead press', weightKg: 45 });
    expect(r.plan.days[0].exercises[2].weightKg).not.toBeNull(); // estimate when not given
    expect(r.skipped).toEqual(['some random note about form!!']);
  });
  it('reads colons inside exercise lines and inline weekday headers', () => {
    const r = parsePlanText('Day 1: Squat 3x5\nLat pulldown: 3 x 10, 50kg\nThu: Bench 3x5', profile);
    expect(r.plan.days.map((d) => d.exercises.map((e) => e.name))).toEqual([['Back squat', 'Lat pulldown'], ['Bench press']]);
    expect(r.plan.schedule[3]).toEqual([r.plan.days[1].id]);
  });
  it('handles a list with no headers and keeps unreadable lines', () => {
    const r = parsePlanText('Squat 3x5\nBench 3x5\n???\n', profile);
    expect(r.days).toBe(1);
    expect(r.plan.days[0].name).toBe('Workout A');
    expect(r.plan.schedule.flat()).toHaveLength(1);
    expect(r.skipped).toEqual(['???']);
  });
});

const STRONG = `Date,Workout Name,Duration,Exercise Name,Set Order,Weight,Reps,Distance,Seconds,Notes,Workout Notes,RPE
2026-11-02 18:30:00,Upper A,1h 2m,Bench Press (Barbell),W,40,10,0,0,,,
2026-11-02 18:30:00,Upper A,1h 2m,Bench Press (Barbell),1,80,8,0,0,,,
2026-11-02 18:30:00,Upper A,1h 2m,Bench Press (Barbell),2,80,8,0,0,,,
2026-11-02 18:30:00,Upper A,1h 2m,Bench Press (Barbell),3,80,7,0,0,,,
2026-11-02 18:30:00,Upper A,1h 2m,Pull Up,1,0,8,0,0,,,
2026-11-02 18:30:00,Upper A,1h 2m,Pull Up,2,0,7,0,0,,,
2026-11-04 07:10:00,Morning run,30m,Running,1,0,0,5,1800,,,
2026-11-05 18:00:00,Lower A,55m,Squat (Barbell),1,100,5,0,0,,,
2026-11-05 18:00:00,Lower A,55m,Squat (Barbell),2,100,5,0,0,,,
2026-11-05 18:00:00,Lower A,55m,Plank,1,0,0,0,60,,,
2026-11-09 18:30:00,Upper A,1h,Bench Press (Barbell),1,82.5,8,0,0,,,
2026-11-09 18:30:00,Upper A,1h,Bench Press (Barbell),2,82.5,8,0,0,,,
2026-11-09 18:30:00,Upper A,1h,"Row, Seated (Cable)",1,60,10,0,0,"note, with comma",,
`;
const HEVY = `"title","start_time","end_time","description","exercise_title","superset_id","exercise_notes","set_index","set_type","weight_kg","reps","distance_km","duration_seconds","rpe"
"Push","26 Nov 2026, 18:30","26 Nov 2026, 19:25","","Bench Press (Barbell)","","","0","warmup","40","10","","",""
"Push","26 Nov 2026, 18:30","26 Nov 2026, 19:25","","Bench Press (Barbell)","","","1","normal","85","6","","",""
"Push","26 Nov 2026, 18:30","26 Nov 2026, 19:25","","Lateral Raise (Dumbbell)","","","0","normal","10","15","","",""
"Push","26 Nov 2026, 18:30","26 Nov 2026, 19:25","","Lateral Raise (Dumbbell)","","","1","dropset","6","12","","",""
`;

describe('Strong and Hevy exports', () => {
  it('reads dates', () => {
    expect(parseStamp('26 Nov 2026, 18:30')).toEqual({ date: '2026-11-26', time: '18:30' });
    expect(parseStamp('2026-11-02 18:30:00')).toEqual({ date: '2026-11-02', time: '18:30' });
  });
  it('reads a Strong export', () => {
    const r = parseWorkoutExport(STRONG);
    expect(r.source).toBe('Strong');
    expect(r.unitGuessed).toBe(true);
    expect(r.workouts).toHaveLength(4);
    expect(r.workouts[0].exercises[0].sets).toHaveLength(4);
    expect(r.workouts[0].durationMin).toBe(62);
    const s = workoutsToSessions(r.workouts, r.source);
    const upper = s.find((x) => x.date === '2026-11-02')!;
    expect(upper.sets.filter((x) => x.name === 'Bench press')).toHaveLength(3); // warm-up dropped
    expect(upper.sets.find((x) => x.name === 'Pull-ups')!.weightKg).toBeNull();
    const run = s.find((x) => x.date === '2026-11-04')!;
    expect(run).toMatchObject({ kind: 'walk', walkMinutes: 30 });
    // stable ids: importing twice gives the same ids
    expect(workoutsToSessions(parseWorkoutExport(STRONG).workouts, 'Strong').map((x) => x.id)).toEqual(s.map((x) => x.id));
  });
  it('converts pounds when asked', () => {
    const r = parseWorkoutExport(STRONG, true);
    expect(r.workouts[0].exercises[0].sets[1].weightKg).toBe(36.25);
  });
  it('reads a Hevy export', () => {
    const r = parseWorkoutExport(HEVY);
    expect(r.source).toBe('Hevy');
    expect(r.workouts).toHaveLength(1);
    expect(r.workouts[0].durationMin).toBe(55);
    const [s] = workoutsToSessions(r.workouts, 'Hevy');
    expect(s.sets.map((x) => x.name)).toEqual(['Bench press', 'Lateral raise', 'Lateral raise']);
  });
  it('builds a plan from recent workouts', () => {
    const r = parseWorkoutExport(STRONG);
    const plan = planFromWorkouts(r.workouts, profile);
    expect(plan.days.map((d) => d.name)).toEqual(['Upper A', 'Lower A']);
    const upper = plan.days[0];
    // latest Upper A session: bench 2x8 @ 82.5 + row
    expect(upper.exercises[0]).toMatchObject({ name: 'Bench press', sets: 2, reps: 8, weightKg: 82.5 });
    expect(upper.exercises[1].name).toBe('Row, Seated (Cable)'.replace(/^r/, 'R'));
    expect(plan.schedule[0]).toContain(upper.id);
    expect(plan.schedule[3]).toContain(plan.days[1].id);
    expect(plan.days[1].exercises[1]).toMatchObject({ name: 'Plank', seconds: 60, reps: null });
  });
  it('rejects other files', () => {
    expect(() => parseWorkoutExport('a,b\n1,2')).toThrow(/Strong or Hevy/);
  });
});
