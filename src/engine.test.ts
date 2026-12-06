import { describe, it, expect } from 'vitest';
import * as E from './engine';
import type { Daily, Plan, Profile, Session } from './types';

const profile: Profile = {
  name: 'A', weightKg: 80, heightCm: 178, age: 30, goal: 'muscle', proteinPerKg: 1.8, sleepTargetH: 7,
  reminders: { sleep: { enabled: true, time: '08:00' }, workout: { enabled: true, time: '18:00' }, walk: { enabled: true, time: '19:00' }, protein: { enabled: true, time: '21:00' }, recap: { enabled: true, time: '20:00' } },
  theme: 'night', createdAt: '2026-11-01',
};
let n = 0;
const sess = (date: string, kind: Session['kind'] = 'strength', completed = true, finishedAt?: string): Session => ({
  id: String(n++), date, dayId: 'a', dayName: 'A', kind, startedAt: `${date}T10:00:00`, finishedAt: finishedAt ?? `${date}T11:00:00`,
  completed, sets: [], walkMinutes: kind === 'walk' ? 30 : null, plannedSets: 3,
});

describe('protein', () => {
  it('80 kg at 1.8 g/kg = 144 g', () => expect(E.proteinTarget(profile)).toBe(144));
});

describe('levels', () => {
  // today = Wed 2026-12-09; current week starts Mon 12-07; previous weeks start 11-30, 11-23, 11-16, 11-09
  const today = '2026-12-09';
  it('3 sessions a week for 4 weeks = Lv 3', () => {
    const s = ['2026-11-09', '2026-11-11', '2026-11-13', '2026-11-16', '2026-11-18', '2026-11-20', '2026-11-23', '2026-11-25', '2026-11-27', '2026-11-30', '2026-12-02', '2026-12-04'].map((d) => sess(d));
    const st = E.computeStats(s, [], profile, today)[0];
    expect(st.level).toBe(3);
    expect(st.thisWeek).toBe(0);
  });
  it('a new Monday does not reset the level', () => {
    const s = ['2026-11-30', '2026-12-02', '2026-11-23', '2026-11-25'].map((d) => sess(d));
    expect(E.computeStats(s, [], profile, '2026-12-07')[0].level).toBe(1); // 4 sessions / 4 weeks
  });
  it('one missed week only dips the level', () => {
    const s = ['2026-11-09', '2026-11-11', '2026-11-16', '2026-11-18', '2026-11-30', '2026-12-02'].map((d) => sess(d)); // week of 11-23 missed
    const st = E.computeStats(s, [], profile, today)[0];
    expect(st.score).toBeCloseTo(1.5);
    expect(st.level).toBe(1);
    expect(st.progress).toBeCloseTo(0.5);
  });
  it('a strong current week counts live', () => {
    const s = ['2026-12-07', '2026-12-08', '2026-12-09', '2026-12-09'].map((d) => sess(d));
    expect(E.computeStats(s, [], profile, today)[0].score).toBe(1);
  });
  it('unfinished sessions do not count, walks feed cardio', () => {
    const s = [sess('2026-12-01', 'strength', false), sess('2026-12-01', 'walk'), sess('2026-12-02', 'walk'), sess('2026-12-03', 'walk'), sess('2026-12-04', 'walk')];
    const [st, ca] = E.computeStats(s, [], profile, today);
    expect(st.level).toBe(0);
    expect(ca.level).toBe(1);
  });
  it('caps at Lv 4', () => expect(E.sessionLevel(6)).toEqual({ level: 4, progress: 1 }));
  it('focus thresholds', () => {
    expect(E.focusLevel(0.5).level).toBe(0);
    expect(E.focusLevel(2).level).toBe(1);
    expect(E.focusLevel(4).level).toBe(2);
    expect(E.focusLevel(6).level).toBe(3);
    expect(E.focusLevel(7).level).toBe(4);
    expect(E.focusLevel(4).progress).toBeCloseTo(0.5);
  });
  it('focus days need both sleep and protein', () => {
    const d: Daily[] = [{ date: '2026-12-01', proteinG: 150, sleepH: 7.5 }, { date: '2026-12-02', proteinG: 100, sleepH: 8 }, { date: '2026-12-03', proteinG: 150, sleepH: 6 }];
    expect(E.focusDays(d, profile)).toEqual(['2026-12-01']);
  });
});

describe('windows', () => {
  it('strength recovers in 48 h, 24 h with protein hit', () => {
    const s = [sess('2026-12-05', 'strength', true, '2026-12-05T10:00:00')];
    expect(E.strengthWindow(s, [], profile, new Date('2026-12-06T12:00:00')).open).toBe(false);
    expect(E.strengthWindow(s, [], profile, new Date('2026-12-07T10:00:00')).open).toBe(true);
    const d = [{ date: '2026-12-05', proteinG: 150, sleepH: null }];
    expect(E.strengthWindow(s, d, profile, new Date('2026-12-06T10:30:00')).open).toBe(true);
  });
  it('cardio closes after a walk today', () => {
    expect(E.cardioWindow([sess('2026-12-06', 'walk')], '2026-12-06').open).toBe(false);
    expect(E.cardioWindow([sess('2026-12-05', 'walk')], '2026-12-06').open).toBe(true);
  });
});

describe('rank', () => {
  it('starts at 1 and never needs negative xp', () => {
    expect(E.rankOf(0).rank).toBe(1);
    expect(E.rankOf(100).rank).toBe(2);
    expect(E.rankOf(3600).rank).toBe(7);
    expect(E.rankOf(1e9).rank).toBe(50);
  });
  it('sleep bonus gives +25% xp', () => {
    const d = [{ date: '2026-12-06', proteinG: 0, sleepH: 8 }];
    expect(E.sessionXp(sess('2026-12-06'), d, profile)).toBe(125);
    expect(E.sessionXp(sess('2026-12-05'), d, profile)).toBe(100);
  });
});

const plan: Plan = {
  days: [
    { id: 'a', name: 'A', kind: 'strength', walkMinutes: null, exercises: [
      { id: 'sq', name: 'Squat', sets: 3, reps: 5, seconds: null, weightKg: 80, restSec: 120, incrementKg: 2.5 },
      { id: 'pu', name: 'Pull-ups', sets: 3, reps: 8, seconds: null, weightKg: null, restSec: 90, incrementKg: 0 },
      { id: 'pl', name: 'Plank', sets: 3, reps: null, seconds: 45, weightKg: null, restSec: 60, incrementKg: 0 },
    ] },
    { id: 'w', name: 'Walk', kind: 'walk', walkMinutes: 30, exercises: [] },
  ],
  schedule: [['a'], ['w'], [], [], [], [], []],
  autoProgress: true, startedAt: '2026-11-01',
};

describe('plan and heat', () => {
  it('weekly plan counts', () => expect(E.weeklyPlanCounts(plan)).toEqual({ strength: 1, cardio: 1 }));
  it('planned for date uses weekday', () => {
    expect(E.plannedForDate(plan, '2026-12-07').map((d) => d.id)).toEqual(['a']); // Monday
    expect(E.plannedForDate(plan, '2026-12-08').map((d) => d.id)).toEqual(['w']);
  });
  it('heat counts consecutive complete weeks', () => {
    const s = [sess('2026-11-23'), sess('2026-11-24', 'walk'), sess('2026-11-30'), sess('2026-12-01', 'walk')];
    expect(E.heatStars(plan, s, '2026-12-09')).toBe(2);
    expect(E.heatStars(plan, s.slice(0, 3), '2026-12-09')).toBe(0);
  });
});

describe('auto-progress', () => {
  it('bumps weight, reps and seconds only when all sets met', () => {
    const s = sess('2026-12-06');
    s.sets = [
      ...[0, 1, 2].map((i) => ({ exerciseId: 'sq', name: 'Squat', setIndex: i, reps: 5, seconds: null, weightKg: 80 })),
      ...[0, 1, 2].map((i) => ({ exerciseId: 'pu', name: 'Pull-ups', setIndex: i, reps: i === 2 ? 6 : 8, seconds: null, weightKg: null })),
      ...[0, 1, 2].map((i) => ({ exerciseId: 'pl', name: 'Plank', setIndex: i, reps: null, seconds: 45, weightKg: null })),
    ];
    const { exercises, notes } = E.progressExercises(plan.days[0].exercises, s);
    expect(exercises[0].weightKg).toBe(82.5);
    expect(exercises[1].reps).toBe(8);
    expect(exercises[2].seconds).toBe(50);
    expect(notes).toHaveLength(2);
  });
});

describe('records and history', () => {
  it('finds best set and detects a new PR', () => {
    const s = sess('2026-12-01');
    s.sets = [{ exerciseId: 'b', name: 'Bench', setIndex: 0, reps: 8, seconds: null, weightKg: 60 }];
    expect(E.personalRecords([s])[0].weightKg).toBe(60);
    expect(E.isPR([s], { name: 'Bench', reps: 8, weightKg: 62.5, seconds: null })).toBe(true);
    expect(E.isPR([s], { name: 'Bench', reps: 5, weightKg: 60, seconds: null })).toBe(false);
  });
  it('weekly volume sums reps x kg', () => {
    const s = sess('2026-12-07');
    s.sets = [{ exerciseId: 'b', name: 'Bench', setIndex: 0, reps: 10, seconds: null, weightKg: 50 }];
    const v = E.weeklyVolume([s], '2026-12-09');
    expect(v[7].kg).toBe(500);
  });
  it('missions reflect this week', () => {
    const m = E.weeklyMissions(plan, [sess('2026-12-07')], [{ date: '2026-12-07', proteinG: 150, sleepH: 8 }], profile, '2026-12-09');
    expect(m.map((x) => x.value)).toEqual([1, 0, 1, 1]);
  });
});

describe('ski countdown', () => {
  it('moves through phases toward the trip', () => {
    expect(E.skiCountdown('2027-01-25', '2026-12-06')?.phase).toBe('Build strength');
    expect(E.skiCountdown('2027-01-25', '2027-01-01')?.phase).toBe('Power and endurance');
    expect(E.skiCountdown('2027-01-25', '2027-01-20')?.phase).toBe('Taper week');
    expect(E.skiCountdown('2027-01-25', '2027-01-20')?.daysLeft).toBe(5);
    expect(E.skiCountdown('2027-01-25', '2027-02-10')).toBeNull();
    expect(E.skiCountdown(undefined, '2027-01-01')).toBeNull();
  });
});
