import type { Daily, Goal, Plan, PlanExercise, Profile, Session } from './types';
import { addDays, weekStart, weekdayIndex } from './dates';

/* ---------- Protein ---------- */
// ISSN position stand: 1.4–2.0 g/kg/day for exercising people.
export const PROTEIN_PER_KG: Record<Goal, number> = { muscle: 1.8, fitter: 1.6, fat: 2.0, ski: 1.6 };
export function proteinTarget(p: Pick<Profile, 'weightKg' | 'proteinPerKg'>): number {
  return Math.round(p.weightKg * p.proteinPerKg);
}

/* ---------- Session classification ---------- */
export type StatKey = 'strength' | 'cardio' | 'focus';
export function statOf(s: Session): 'strength' | 'cardio' {
  return s.kind === 'walk' ? 'cardio' : 'strength';
}
const done = (ss: Session[]) => ss.filter((s) => s.completed);

/* ---------- Weekly counting ---------- */
/** Count of items per week for the 4 weeks before the current one, and the current week. */
function weekly(dates: string[], todayStr: string) {
  const cur = weekStart(todayStr);
  const prev = [1, 2, 3, 4].map((i) => addDays(cur, -7 * i)); // most recent first
  const count = (ws: string) => dates.filter((d) => weekStart(d) === ws).length;
  return { current: count(cur), previous: prev.map(count) };
}

/** Score = sessions per week, averaged over 4 weeks. The live current week replaces the
 *  oldest week once it helps, so a good week shows straight away and Monday never resets. */
export function weeklyScore(dates: string[], todayStr: string): { score: number; thisWeek: number } {
  const { current, previous } = weekly(dates, todayStr);
  const prev4 = previous.reduce((a, b) => a + b, 0) / 4;
  const withCurrent = (current + previous[0] + previous[1] + previous[2]) / 4;
  return { score: Math.max(prev4, withCurrent), thisWeek: current };
}

export interface StatLevel {
  key: StatKey;
  level: number;      // 0–4
  progress: number;   // 0–1 toward next level (1 when maxed)
  score: number;      // per-week average
  thisWeek: number;
}

/** Strength / cardio: 1 a week = Lv1 … 4+ a week = Lv4 */
export function sessionLevel(score: number): { level: number; progress: number } {
  const level = Math.min(4, Math.floor(score + 1e-9));
  const progress = level >= 4 ? 1 : score - level;
  return { level, progress };
}

/** Focus: days per week with sleep target + protein target. 1–2 = Lv1, 3–4 = Lv2, 5–6 = Lv3, 7 = Lv4 */
export const FOCUS_THRESHOLDS = [1, 3, 5, 7];
export function focusLevel(score: number): { level: number; progress: number } {
  let level = 0;
  for (const t of FOCUS_THRESHOLDS) if (score + 1e-9 >= t) level++;
  if (level >= 4) return { level: 4, progress: 1 };
  const lo = level === 0 ? 0 : FOCUS_THRESHOLDS[level - 1];
  const hi = FOCUS_THRESHOLDS[level];
  return { level, progress: Math.max(0, Math.min(1, (score - lo) / (hi - lo))) };
}

export function focusDays(dailies: Daily[], profile: Profile): string[] {
  const target = proteinTarget(profile);
  return dailies
    .filter((d) => (d.sleepH ?? 0) >= profile.sleepTargetH && d.proteinG >= target)
    .map((d) => d.date);
}

export function computeStats(sessions: Session[], dailies: Daily[], profile: Profile, todayStr: string): StatLevel[] {
  const ok = done(sessions);
  const sDates = ok.filter((s) => statOf(s) === 'strength').map((s) => s.date);
  const cDates = ok.filter((s) => statOf(s) === 'cardio').map((s) => s.date);
  const s = weeklyScore(sDates, todayStr);
  const c = weeklyScore(cDates, todayStr);
  const f = weeklyScore(focusDays(dailies, profile), todayStr);
  return [
    { key: 'strength', ...sessionLevel(s.score), score: s.score, thisWeek: s.thisWeek },
    { key: 'cardio', ...sessionLevel(c.score), score: c.score, thisWeek: c.thisWeek },
    { key: 'focus', ...focusLevel(f.score), score: f.score, thisWeek: f.thisWeek },
  ];
}

/* ---------- Windows ---------- */
export interface WindowState { open: boolean; opensAt: Date | null }
/** Strength recovers 48 h after a finished session, 24 h if protein target was hit that day. */
export function strengthWindow(sessions: Session[], dailies: Daily[], profile: Profile, now: Date): WindowState {
  const last = done(sessions)
    .filter((s) => statOf(s) === 'strength' && s.finishedAt)
    .sort((a, b) => (a.finishedAt! < b.finishedAt! ? 1 : -1))[0];
  if (!last) return { open: true, opensAt: null };
  const day = dailies.find((d) => d.date === last.date);
  const hours = day && day.proteinG >= proteinTarget(profile) ? 24 : 48;
  const opensAt = new Date(new Date(last.finishedAt!).getTime() + hours * 3600_000);
  return { open: now >= opensAt, opensAt };
}
/** Cardio reopens every day. */
export function cardioWindow(sessions: Session[], todayStr: string): WindowState {
  const did = done(sessions).some((s) => statOf(s) === 'cardio' && s.date === todayStr);
  return { open: !did, opensAt: null };
}
/** Sleep bonus: slept at least the target last night (logged on today's date). */
export function sleepBonus(dailies: Daily[], profile: Profile, todayStr: string): boolean {
  const d = dailies.find((x) => x.date === todayStr);
  return (d?.sleepH ?? 0) >= profile.sleepTargetH;
}

/* ---------- XP and rank ---------- */
export function sessionXp(s: Session, dailies: Daily[], profile: Profile): number {
  if (!s.completed) return 0;
  const base = 100;
  return sleepBonus(dailies, profile, s.date) ? Math.round(base * 1.25) : base;
}
export function totalXp(sessions: Session[], dailies: Daily[], profile: Profile): number {
  const fromSessions = sessions.reduce((a, s) => a + sessionXp(s, dailies, profile), 0);
  return fromSessions + focusDays(dailies, profile).length * 50;
}
/** Rank r needs 100·(r-1)² XP. Never drops. Capped at 50. */
export function rankOf(xp: number): { rank: number; progress: number } {
  const r = Math.min(50, Math.floor(Math.sqrt(xp / 100)) + 1);
  if (r >= 50) return { rank: 50, progress: 1 };
  const lo = 100 * (r - 1) ** 2, hi = 100 * r ** 2;
  return { rank: r, progress: (xp - lo) / (hi - lo) };
}

/* ---------- Plan helpers ---------- */
export function plannedForDate(plan: Plan, date: string) {
  const ids = plan.schedule[weekdayIndex(date)] ?? [];
  return ids.map((id) => plan.days.find((d) => d.id === id)).filter(Boolean) as Plan['days'];
}
export function weeklyPlanCounts(plan: Plan) {
  let strength = 0, cardio = 0;
  plan.schedule.forEach((ids) => ids.forEach((id) => {
    const d = plan.days.find((x) => x.id === id);
    if (!d) return;
    if (d.kind === 'walk') cardio++; else strength++;
  }));
  return { strength, cardio };
}

/* ---------- Heat streak ---------- */
/** Consecutive finished weeks (before the current one) where the plan's weekly sessions were all done. 0–5. */
export function heatStars(plan: Plan, sessions: Session[], todayStr: string): number {
  const goal = weeklyPlanCounts(plan);
  if (goal.strength + goal.cardio === 0) return 0;
  const ok = done(sessions);
  let stars = 0;
  let ws = addDays(weekStart(todayStr), -7);
  const thisWeekDone = weekCompleted(ok, goal, weekStart(todayStr));
  while (stars < 5) {
    if (!weekCompleted(ok, goal, ws)) break;
    stars++;
    ws = addDays(ws, -7);
  }
  return Math.min(5, stars + (thisWeekDone ? 1 : 0));
}
function weekCompleted(ok: Session[], goal: { strength: number; cardio: number }, ws: string) {
  const inWeek = ok.filter((s) => weekStart(s.date) === ws);
  const st = inWeek.filter((s) => statOf(s) === 'strength').length;
  const ca = inWeek.filter((s) => statOf(s) === 'cardio').length;
  return st >= goal.strength && ca >= goal.cardio;
}

/* ---------- Missions ---------- */
export interface Mission { id: string; title: string; value: number; target: number; stat: StatKey | 'protein' }
export function weeklyMissions(plan: Plan, sessions: Session[], dailies: Daily[], profile: Profile, todayStr: string): Mission[] {
  const ws = weekStart(todayStr);
  const goal = weeklyPlanCounts(plan);
  const ok = done(sessions).filter((s) => weekStart(s.date) === ws);
  const week = dailies.filter((d) => weekStart(d.date) === ws);
  const pt = proteinTarget(profile);
  return [
    { id: 'workouts', title: `Finish ${goal.strength} planned workouts`, value: ok.filter((s) => statOf(s) === 'strength').length, target: Math.max(1, goal.strength), stat: 'strength' },
    { id: 'walks', title: `Do ${goal.cardio} planned walks`, value: ok.filter((s) => statOf(s) === 'cardio').length, target: Math.max(1, goal.cardio), stat: 'cardio' },
    { id: 'sleep', title: `Sleep ${profile.sleepTargetH} h+ on 5 nights`, value: week.filter((d) => (d.sleepH ?? 0) >= profile.sleepTargetH).length, target: 5, stat: 'focus' },
    { id: 'protein', title: `Hit ${pt} g protein on 5 days`, value: week.filter((d) => d.proteinG >= pt).length, target: 5, stat: 'protein' },
  ];
}

/* ---------- Challenges ---------- */
export interface Challenge { id: string; title: string; value: number; target: number; reward: string }
function longestStreak(dates: string[]): number {
  const set = new Set(dates);
  let best = 0;
  for (const d of set) {
    if (set.has(addDays(d, -1))) continue;
    let n = 1, cur = d;
    while (set.has(addDays(cur, 1))) { n++; cur = addDays(cur, 1); }
    best = Math.max(best, n);
  }
  return best;
}
export function challenges(sessions: Session[], dailies: Daily[], profile: Profile, stats: StatLevel[], heat: number): Challenge[] {
  const ok = done(sessions);
  const workouts = ok.filter((s) => statOf(s) === 'strength').length;
  const walks = ok.filter((s) => statOf(s) === 'cardio').length;
  const pt = proteinTarget(profile);
  const proteinStreak = longestStreak(dailies.filter((d) => d.proteinG >= pt).map((d) => d.date));
  const sleepStreak = longestStreak(dailies.filter((d) => (d.sleepH ?? 0) >= profile.sleepTargetH).map((d) => d.date));
  const totalSets = ok.reduce((a, s) => a + s.sets.length, 0);
  const allMax = stats.every((s) => s.level >= 4) ? 1 : 0;
  return [
    { id: 'first', title: 'First workout', value: Math.min(workouts, 1), target: 1, reward: 'Badge' },
    { id: 'w10', title: '10 workouts', value: workouts, target: 10, reward: 'Badge' },
    { id: 'w50', title: '50 workouts', value: workouts, target: 50, reward: 'Badge' },
    { id: 'w100', title: '100 workouts', value: workouts, target: 100, reward: 'Badge' },
    { id: 'walk25', title: '25 walks', value: walks, target: 25, reward: 'Badge' },
    { id: 'sets500', title: '500 sets', value: totalSets, target: 500, reward: 'Badge' },
    { id: 'protein7', title: 'Protein target 7 days in a row', value: proteinStreak, target: 7, reward: 'Badge' },
    { id: 'sleep7', title: `Sleep ${profile.sleepTargetH} h+ 7 nights in a row`, value: sleepStreak, target: 7, reward: 'Badge' },
    { id: 'heat4', title: '4 Heat stars', value: heat, target: 4, reward: 'Badge' },
    { id: 'allmax', title: 'All three stats at Lv 4', value: allMax, target: 1, reward: 'Badge' },
  ];
}
/** Themes unlock with completed challenges. */
export const THEMES = [
  { id: 'night', name: 'Night', accent: '#9B5CFF', need: 0 },
  { id: 'sunset', name: 'Sunset', accent: '#FF4F9A', need: 3 },
  { id: 'ocean', name: 'Ocean', accent: '#14B8A6', need: 6 },
  { id: 'gold', name: 'Gold', accent: '#E0A100', need: 10 },
];

/* ---------- Auto-progress ---------- */
/** After a finished session: exercises where every planned set was met get a bump. Returns updated exercises + notes. */
export function progressExercises(exercises: PlanExercise[], session: Session): { exercises: PlanExercise[]; notes: string[] } {
  const notes: string[] = [];
  const next = exercises.map((ex) => {
    const sets = session.sets.filter((s) => s.exerciseId === ex.id);
    if (sets.length < ex.sets) return ex;
    const met = sets.every((s) =>
      (ex.reps == null || (s.reps ?? 0) >= ex.reps) &&
      (ex.seconds == null || (s.seconds ?? 0) >= ex.seconds) &&
      (ex.weightKg == null || (s.weightKg ?? 0) >= ex.weightKg));
    if (!met) return ex;
    if (ex.weightKg != null) {
      const w = Math.round((ex.weightKg + ex.incrementKg) * 100) / 100;
      notes.push(`${ex.name}: ${w} kg next time`);
      return { ...ex, weightKg: w };
    }
    if (ex.seconds != null) {
      notes.push(`${ex.name}: ${ex.seconds + 5} s next time`);
      return { ...ex, seconds: ex.seconds + 5 };
    }
    if (ex.reps != null) {
      notes.push(`${ex.name}: ${ex.reps + 1} reps next time`);
      return { ...ex, reps: ex.reps + 1 };
    }
    return ex;
  });
  return { exercises: next, notes };
}

/* ---------- History ---------- */
export function weeklyVolume(sessions: Session[], todayStr: string, weeks = 8) {
  const cur = weekStart(todayStr);
  return Array.from({ length: weeks }, (_, i) => {
    const ws = addDays(cur, -7 * (weeks - 1 - i));
    const inWeek = done(sessions).filter((s) => weekStart(s.date) === ws);
    const kg = inWeek.reduce((a, s) => a + s.sets.reduce((b, x) => b + (x.reps ?? 0) * (x.weightKg ?? 0), 0), 0);
    const walkMin = inWeek.reduce((a, s) => a + (s.walkMinutes ?? 0), 0);
    return { weekStart: ws, kg, walkMin };
  });
}
export function averages(dailies: Daily[], todayStr: string, days = 14) {
  const from = addDays(todayStr, -(days - 1));
  const inRange = dailies.filter((d) => d.date >= from && d.date <= todayStr);
  const sleeps = inRange.map((d) => d.sleepH).filter((x): x is number => x != null);
  const proteins = inRange.filter((d) => d.proteinG > 0).map((d) => d.proteinG);
  const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
  return { sleep: avg(sleeps), protein: avg(proteins) };
}
export interface PR { name: string; weightKg: number | null; reps: number | null; seconds: number | null; date: string }
/** Best set per exercise: highest estimated 1RM (Epley) for weighted, most reps / seconds otherwise. */
export function personalRecords(sessions: Session[]): PR[] {
  const best = new Map<string, { score: number; pr: PR }>();
  for (const s of done(sessions)) for (const x of s.sets) {
    const score = x.weightKg != null ? x.weightKg * (1 + (x.reps ?? 0) / 30) : (x.reps ?? 0) + (x.seconds ?? 0);
    const cur = best.get(x.name);
    if (!cur || score > cur.score) best.set(x.name, { score, pr: { name: x.name, weightKg: x.weightKg, reps: x.reps, seconds: x.seconds, date: s.date } });
  }
  return [...best.values()].sort((a, b) => (a.pr.date < b.pr.date ? 1 : -1)).map((b) => b.pr);
}
export function isPR(sessions: Session[], set: { name: string; weightKg: number | null; reps: number | null; seconds: number | null }): boolean {
  const prs = personalRecords(sessions).find((p) => p.name === set.name);
  if (!prs) return false;
  const sc = (x: typeof set) => (x.weightKg != null ? x.weightKg * (1 + (x.reps ?? 0) / 30) : (x.reps ?? 0) + (x.seconds ?? 0));
  return sc(set) > sc(prs);
}

export interface GoalCountdown { daysLeft: number; phase: string; tip: string }
/** Countdown to a dated goal (ski trip), with the training phase for this week. */
export function skiCountdown(goalDate: string | undefined, todayStr: string): GoalCountdown | null {
  if (!goalDate || !/^\d{4}-\d{2}-\d{2}$/.test(goalDate)) return null;
  const daysLeft = Math.round((Date.parse(goalDate + 'T12:00:00Z') - Date.parse(todayStr + 'T12:00:00Z')) / 86_400_000);
  if (daysLeft < -3) return null;
  if (daysLeft <= 0) return { daysLeft, phase: 'Trip time', tip: 'Warm up with leg swings and a few squats before the first run. Have fun.' };
  if (daysLeft <= 7) return { daysLeft, phase: 'Taper week', tip: 'Do 2 sets instead of 3 and keep the weights. Sleep well, arrive with fresh legs.' };
  if (daysLeft <= 21) return { daysLeft, phase: 'Peak', tip: 'Hardest weeks: keep adding weight, push wall sits longer and make cardio 45 min.' };
  if (daysLeft <= 42) return { daysLeft, phase: 'Power and endurance', tip: 'Jumps go first while fresh. Add 10 s to wall sits each week.' };
  return { daysLeft, phase: 'Build strength', tip: 'Focus on clean squats, hinges and lunges. Weight goes up as reps get easy.' };
}
