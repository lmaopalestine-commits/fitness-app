import type { DayKind, Plan, PlanDay, PlanExercise, Profile, Session, SetLog } from './types';
import { exerciseFor, findLib, type GenOptions } from './generator';
import { uid } from './templates';

/* ---------- exercise names ---------- */

/** Common names from other apps and from people's notes -> names in our library. */
const ALIASES: [RegExp, string][] = [
  [/^(back |barbell |high bar |low bar )?squats?( \(barbell\))?$/, 'Back squat'],
  [/^(barbell )?bench( press)?( \(barbell\))?$/, 'Bench press'],
  [/^(dumbbell bench press|bench press \(dumbbell\)|db bench( press)?)$/, 'Dumbbell bench press'],
  [/^incline (bench )?press \(dumbbell\)$|^incline (db|dumbbell) (bench )?press$/, 'Incline dumbbell press'],
  [/^(conventional |barbell )?deadlifts?( \(barbell\))?$/, 'Deadlift'],
  [/^(romanian deadlift|rdl)( \(barbell\))?$/, 'Romanian deadlift'],
  [/^(romanian deadlift|rdl) \(dumbbell\)$|^(db|dumbbell) (rdl|romanian deadlift)$/, 'Dumbbell Romanian deadlift'],
  [/^(overhead|military|shoulder|ohp)( press)?( \(barbell\))?$|^strict press$/, 'Overhead press'],
  [/^(shoulder press|overhead press|seated shoulder press) \(dumbbell\)$|^(db|dumbbell) (shoulder|overhead) press$/, 'Dumbbell shoulder press'],
  [/^(bent over |barbell |pendlay )?rows?( \(barbell\))?$|^bent over row \(barbell\)$/, 'Barbell row'],
  [/^(bent over one arm row|dumbbell row|one arm (db |dumbbell )?row)( \(dumbbell\))?$|^(db|dumbbell) row$/, 'One-arm dumbbell row'],
  [/^(seated (cable )?row|cable row)( \(cable\))?$/, 'Seated cable row'],
  [/^lat pull ?downs?( \(cable\)| \(machine\))?$/, 'Lat pulldown'],
  [/^pull[ -]?ups?( \(.*\))?$/, 'Pull-ups'],
  [/^chin[ -]?ups?( \(.*\))?$/, 'Chin-ups'],
  [/^push[ -]?ups?$/, 'Push-ups'],
  [/^(triceps |chest |bench )?dips?( \(.*\))?$/, 'Dips'],
  [/^leg press( \(machine\))?$/, 'Leg press'],
  [/^hip thrusts?( \(barbell\))?$/, 'Hip thrust'],
  [/^goblet squats?( \(.*\))?$/, 'Goblet squat'],
  [/^(walking )?lunges? \(dumbbell\)$|^(db |dumbbell )?walking lunges?$/, 'Walking lunges'],
  [/^lunges?$/, 'Lunges'],
  [/^bulgarian split squats?( \(.*\))?$|^bss$/, 'Bulgarian split squat'],
  [/^planks?( hold)?$/, 'Plank'],
  [/^side planks?$/, 'Side plank'],
  [/^(standing )?calf raises?( \(.*\))?$/, 'Standing calf raise'],
  [/^(hanging )?(knee|leg) raises?( \(.*\))?$/, 'Hanging knee raises'],
  [/^glute bridges?$/, 'Glute bridge'],
  [/^(bicep |biceps )?curls? \(dumbbell\)$|^(db |dumbbell )(bicep |biceps )?curls?$|^(bicep |biceps )?curls?$/, 'Dumbbell curl'],
  [/^(bicep |biceps )?curls? \(barbell\)$|^barbell curls?$/, 'Barbell curl'],
  [/^triceps? (push ?down|pressdown)( \(.*\))?$/, 'Triceps pushdown'],
  [/^(lateral|side) raises?( \(.*\))?$/, 'Lateral raise'],
  [/^face pulls?( \(.*\))?$/, 'Face pull'],
  [/^chest press( \(machine\))?$/, 'Chest press machine'],
  [/^wall sits?$/, 'Wall sit'],
  [/^box jumps?$/, 'Box jumps'],
  [/^(bodyweight |air )squats?$/, 'Bodyweight squats'],
  [/^jump squats?$/, 'Jump squats'],
  [/^step[ -]?ups?( \(.*\))?$/, 'Step-ups'],
  [/^inverted rows?$/, 'Inverted rows'],
  [/^dead ?bugs?$/, 'Dead bug'],
];

export function normalizeName(raw: string): string {
  const clean = raw.replace(/\s+/g, ' ').trim();
  const key = clean.toLowerCase();
  for (const [re, name] of ALIASES) if (re.test(key)) return name;
  const lib = findLib(clean) ?? findLib(clean.replace(/s$/, '')) ?? findLib(clean + 's');
  if (lib) return lib.name;
  return clean.charAt(0).toUpperCase() + clean.slice(1);
}

function guessIncrement(name: string) {
  const n = name.toLowerCase();
  if (/dumbbell|\bdb\b|curl|raise|fly|extension/.test(n)) return 2;
  if (/leg press|machine|calf/.test(n)) return 5;
  return 2.5;
}

/** An exercise for a plan, with library defaults (rest, increment) when we know it. */
function planExercise(name: string, o: GenOptions, sets: number, reps: number | null, seconds: number | null, weightKg: number | null | undefined): PlanExercise {
  const lib = findLib(name);
  const base = lib ? exerciseFor(lib, o) : null;
  return {
    id: uid(), name, sets: Math.max(1, Math.min(10, sets)),
    reps: seconds != null ? null : reps ?? base?.reps ?? 10,
    seconds: seconds ?? (reps == null && base?.seconds != null ? base.seconds : null),
    // undefined = not given: use the estimate. null = bodyweight on purpose.
    weightKg: weightKg === undefined ? base?.weightKg ?? null : weightKg,
    restSec: base?.restSec ?? 90,
    incrementKg: base?.incrementKg ?? guessIncrement(name),
  };
}

function genOptions(profile: Profile): GenOptions {
  return { goal: profile.goal, daysPerWeek: 3, minutes: 60, equipment: profile.equipment ?? 'gym', experience: profile.experience ?? 'new', walksPerWeek: 0, weightKg: profile.weightKg };
}

/** Bodyweight-only days count as bodyweight workouts; anything with weight is a gym day. */
function kindOf(ex: PlanExercise[]): DayKind {
  return ex.some((e) => e.weightKg != null) ? 'strength' : 'bodyweight';
}

/** Spread days without a weekday over the week, then add walk days on free days. */
function schedule(days: { day: PlanDay; weekdays: number[] }[]): string[][] {
  const s: string[][] = Array.from({ length: 7 }, () => []);
  for (const d of days) for (const wd of d.weekdays) if (!s[wd].includes(d.day.id)) s[wd].push(d.day.id);
  const free = (order: number[]) => order.find((wd) => s[wd].length === 0);
  for (const d of days) {
    if (d.weekdays.length) continue;
    const wd = free(d.day.kind === 'walk' ? [1, 3, 5, 6, 0, 2, 4] : [0, 2, 4, 1, 3, 5, 6]) ?? (d.day.kind === 'walk' ? 5 : 0);
    s[wd].push(d.day.id);
  }
  return s;
}

/* ---------- pasted text ---------- */

const WEEKDAY_RE: [RegExp, number][] = [
  [/\bmon(day)?\b/i, 0], [/\btue(s|sday)?\b/i, 1], [/\bwed(s|nesday)?\b/i, 2], [/\bthu(r|rs|rsday)?\b/i, 3],
  [/\bfri(day)?\b/i, 4], [/\bsat(urday)?\b/i, 5], [/\bsun(day)?\b/i, 6],
];
const LB = 0.45359237;
const kg = (v: number, unit: string | undefined) => Math.round((/lb/i.test(unit ?? '') ? v * LB : v) * 2) / 2;

export interface TextImport { plan: Plan; skipped: string[]; days: number; exercises: number }

interface ParsedLine { name: string; sets: number | null; reps: number | null; seconds: number | null; weightKg: number | null | undefined; walkMin: number | null }

/** Read one exercise line like "Bench press 3x8 @ 80kg", "4 sets of 10 squats", "Plank 3 x 45s". */
export function parseExerciseLine(line: string): ParsedLine | null {
  let s = ' ' + line + ' ';
  let sets: number | null = null, reps: number | null = null, seconds: number | null = null;
  let weightKg: number | null | undefined;
  // weight: "@ 80kg", "80 kg", "175lb", "@80"
  const w = s.match(/@\s*(\d+(?:[.,]\d+)?)\s*(kgs?|lbs?|pounds?)?|(\d+(?:[.,]\d+)?)\s*(kgs?|lbs?|pounds?)\b/i);
  if (w) { weightKg = kg(parseFloat((w[1] ?? w[3]).replace(',', '.')), w[2] ?? w[4]); s = s.replace(w[0], ' '); }
  if (/\b(bw|bodyweight|body weight)\b/i.test(s) && weightKg === undefined) { weightKg = null; s = s.replace(/\b(bw|bodyweight|body weight)\b/i, ' '); }
  const TIME = '(\\d+)\\s*(s|sec|secs|seconds|m|min|mins|minutes)\\b';
  const toSec = (n: string, u: string) => parseInt(n) * (/^m/i.test(u) ? 60 : 1);
  let m: RegExpMatchArray | null;
  if ((m = s.match(new RegExp(`(\\d+)\\s*[x×*]\\s*${TIME}`, 'i')))) { sets = +m[1]; seconds = toSec(m[2], m[3]); }
  else if ((m = s.match(/(\d+)\s*[x×*]\s*(\d+)(?:\s*[-–/]\s*(\d+))?(?:\s*reps?)?/i))) { sets = +m[1]; reps = +m[2]; }
  else if ((m = s.match(/(\d+)\s*sets?\s*(?:of|x|×)?\s*(\d+)(?:\s*[-–]\s*\d+)?\s*(?:reps?)?/i))) { sets = +m[1]; reps = +m[2]; }
  else if ((m = s.match(new RegExp(`(\\d+)\\s*sets?\\s*(?:of|x|×)?\\s*${TIME}`, 'i')))) { sets = +m[1]; seconds = toSec(m[2], m[3]); }
  else if ((m = s.match(/(\d+)\s*sets?\b/i))) { sets = +m[1]; }
  else if ((m = s.match(/(\d+)\s*reps?\b/i))) { reps = +m[1]; }
  if (m) s = s.replace(m[0], ' ');
  if (sets == null && reps == null && (m = s.match(new RegExp(TIME, 'i')))) { seconds = toSec(m[1], m[2]); s = s.replace(m[0], ' '); }
  const name = s.replace(/\b(sets?|reps?|of)\b/gi, ' ').replace(/[()[\]:|,;]+|\s[–—-]+(?=\s)/g, ' ').replace(/\s+/g, ' ').replace(/^[\s–—-]+|[\s–—-]+$/g, '').trim();
  if (!/[a-z]{3,}/i.test(name) || /\d{2,}/.test(name)) return null;
  const isWalk = /\b(walk|walking|jog|jogging|run|running|cardio|bike|cycling|treadmill|hike)\b/i.test(name);
  if (isWalk) {
    const mins = seconds != null ? Math.round(seconds / 60) : reps ?? null;
    return { name, sets: null, reps: null, seconds: null, weightKg: null, walkMin: mins && mins >= 5 ? mins : 30 };
  }
  return { name, sets, reps, seconds, weightKg, walkMin: null };
}

function headerOf(line: string): { name: string; weekdays: number[] } | null {
  const plain = line.replace(/^#+\s*/, '').trim();
  const isHeader = /^#/.test(line) || /:$/.test(plain) || /^(day|workout|week|session)\s*[\w]+\b/i.test(plain)
    || WEEKDAY_RE.some(([re]) => re.test(plain.split(/[-–:]/)[0]) && plain.split(/\s+/).length <= 6 && !/\d\s*[x×]\s*\d/.test(plain));
  if (!isHeader || /\d\s*[x×*]\s*\d|\bsets?\b|\d\s*(kg|lb)/i.test(plain)) return null;
  const weekdays = WEEKDAY_RE.filter(([re]) => re.test(plain)).map(([, i]) => i);
  let name = plain.replace(/:$/, '');
  for (const [re] of WEEKDAY_RE) name = name.replace(new RegExp(re.source + '\\.?', 'gi'), ' ');
  name = name.replace(/[()[\]/,&+]|\band\b/gi, ' ').replace(/^[\s:–—-]+|[\s:–—-]+$/g, '').replace(/\s+/g, ' ').trim();
  return { name, weekdays };
}

/** Turn pasted notes into a plan. Lines it can't read are returned in `skipped`. */
export function parsePlanText(text: string, profile: Profile): TextImport {
  const o = genOptions(profile);
  const skipped: string[] = [];
  type Draft = { name: string; weekdays: number[]; ex: PlanExercise[]; walkMin: number | null };
  const drafts: Draft[] = [];
  let cur: Draft | null = null;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/^\s*([-*•·▪︎◦]|\d+[.)])\s+/, '').trim();
    if (!line) continue;
    // "Sat: walk 45 min" = a header and its only item on one line
    const inlineM = line.match(/^([^:]{2,40}):\s*(.*\d.*)$/);
    const inline = inlineM && (WEEKDAY_RE.some(([re]) => re.test(inlineM[1])) || /^(day|workout|week|session)\b/i.test(inlineM[1])) ? inlineM : null;
    const h = headerOf(inline && headerOf(inline[1] + ':') ? inline[1] + ':' : line);
    if (h) { cur = { name: h.name, weekdays: h.weekdays, ex: [], walkMin: null }; drafts.push(cur); if (!inline || !headerOf(inline[1] + ':')) continue; }
    const body = inline && h ? inline[2] : line;
    const p = parseExerciseLine(body);
    // a line with no numbers must look like an exercise name, not a note
    const known = p && (/\d/.test(body) || p.walkMin != null || findLib(normalizeName(p.name)) || (p.name.split(' ').length <= 4 && /^[a-z][a-z\s'()-]*$/i.test(p.name)));
    if (!p || !known) { skipped.push(raw.trim()); continue; }
    if (p.walkMin != null) {
      // a walk under its own header becomes that day; otherwise its own walk day
      if (cur && cur.ex.length === 0 && cur.walkMin == null) cur.walkMin = p.walkMin;
      else drafts.push({ name: 'Walk', weekdays: cur && !cur.ex.length ? [] : cur?.weekdays ?? [], ex: [], walkMin: p.walkMin });
      continue;
    }
    if (!cur || cur.walkMin != null) { cur = { name: '', weekdays: [], ex: [], walkMin: null }; drafts.push(cur); }
    const name = normalizeName(p.name);
    cur.ex.push(planExercise(name, o, p.sets ?? 3, p.reps, p.seconds, p.weightKg));
  }
  const days: { day: PlanDay; weekdays: number[] }[] = [];
  let n = 0;
  for (const d of drafts) {
    if (d.walkMin != null && !d.ex.length) {
      days.push({ day: { id: uid(), name: d.name && !/^(day|workout)\b/i.test(d.name) ? d.name : 'Walk', kind: 'walk', exercises: [], walkMinutes: d.walkMin }, weekdays: d.weekdays });
      continue;
    }
    if (!d.ex.length) continue;
    n++;
    const name = d.name || `Workout ${String.fromCharCode(64 + n)}`;
    days.push({ day: { id: uid(), name, kind: kindOf(d.ex), exercises: d.ex, walkMinutes: null }, weekdays: d.weekdays });
  }
  // merge walk days that share the same minutes
  const walks = days.filter((d) => d.day.kind === 'walk');
  const merged: typeof days = [];
  for (const d of days) {
    if (d.day.kind !== 'walk') { merged.push(d); continue; }
    const same = merged.find((x) => x.day.kind === 'walk' && x.day.name === d.day.name && x.day.walkMinutes === d.day.walkMinutes);
    if (same && d.weekdays.length) same.weekdays.push(...d.weekdays);
    else if (!same) merged.push(d);
    else if (walks.length > 1) merged.push({ ...d, day: { ...d.day, id: uid() } });
  }
  const plan: Plan = { days: merged.map((d) => d.day), schedule: schedule(merged), autoProgress: true, startedAt: new Date().toISOString() };
  return { plan, skipped, days: merged.filter((d) => d.day.kind !== 'walk').length, exercises: merged.reduce((a, d) => a + d.day.exercises.length, 0) };
}

/* ---------- Strong / Hevy CSV ---------- */

export function parseCsv(text: string): string[][] {
  const t = text.replace(/^﻿/, '');
  const first = t.split(/\r?\n/, 1)[0];
  const delim = (first.match(/;/g)?.length ?? 0) > (first.match(/,/g)?.length ?? 0) ? ';' : first.includes('\t') && !first.includes(',') ? '\t' : ',';
  const rows: string[][] = [];
  let row: string[] = [], field = '', q = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) {
      if (c === '"') { if (t[i + 1] === '"') { field += '"'; i++; } else q = false; }
      else field += c;
    } else if (c === '"') q = true;
    else if (c === delim) { row.push(field); field = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && t[i + 1] === '\n') i++;
      row.push(field); field = '';
      if (row.some((x) => x.trim() !== '')) rows.push(row);
      row = [];
    } else field += c;
  }
  row.push(field);
  if (row.some((x) => x.trim() !== '')) rows.push(row);
  return rows;
}

export interface ImportedSet { weightKg: number | null; reps: number | null; seconds: number | null; distanceKm: number | null; warmup: boolean; drop: boolean }
export interface ImportedWorkout {
  key: string; name: string; date: string; start: string; end: string | null; durationMin: number | null;
  exercises: { name: string; sets: ImportedSet[] }[];
}
export interface ExportImport { source: 'Strong' | 'Hevy'; workouts: ImportedWorkout[]; unitGuessed: boolean }

const MONTHS: Record<string, number> = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
const pad = (n: number) => String(n).padStart(2, '0');

/** Local date/time from "2026-05-11 18:30:00", "2026-05-11T18:30", or Hevy's "26 Nov 2024, 18:30". */
export function parseStamp(s: string): { date: string; time: string } | null {
  const v = s.trim();
  let m = v.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T](\d{1,2}):(\d{2}))?/);
  if (m) return { date: `${m[1]}-${pad(+m[2])}-${pad(+m[3])}`, time: `${pad(+(m[4] ?? 12))}:${m[5] ?? '00'}` };
  m = v.match(/^(\d{1,2})\s+([A-Za-z]{3})[a-z]*\s+(\d{4}),?\s*(\d{1,2}):(\d{2})/);
  if (m && MONTHS[m[2].toLowerCase()]) return { date: `${m[3]}-${pad(MONTHS[m[2].toLowerCase()])}-${pad(+m[1])}`, time: `${pad(+m[4])}:${m[5]}` };
  m = v.match(/^([A-Za-z]{3})[a-z]*\s+(\d{1,2}),?\s+(\d{4}),?\s*(\d{1,2}):(\d{2})/);
  if (m && MONTHS[m[1].toLowerCase()]) return { date: `${m[3]}-${pad(MONTHS[m[1].toLowerCase()])}-${pad(+m[2])}`, time: `${pad(+m[4])}:${m[5]}` };
  return null;
}

function durationMinutes(v: string | undefined): number | null {
  if (!v) return null;
  const s = v.trim();
  let m = s.match(/^(\d+):(\d{2})(?::(\d{2}))?$/);
  if (m) return m[3] != null ? +m[1] * 60 + +m[2] : +m[1];
  if (/^\d+$/.test(s)) return Math.round(+s / 60); // seconds
  m = s.match(/(?:(\d+)\s*h)?\s*(?:(\d+)\s*m)?/);
  if (m && (m[1] || m[2])) return (+(m[1] ?? 0)) * 60 + +(m[2] ?? 0);
  return null;
}

const num = (v: string | undefined) => { if (v == null || v.trim() === '') return null; const n = parseFloat(v.replace(',', '.')); return Number.isFinite(n) ? n : null; };

/**
 * Read a Strong or Hevy CSV export. `lbs` forces pounds when the file doesn't say its unit
 * (older Strong exports have a plain "Weight" column).
 */
export function parseWorkoutExport(text: string, lbs = false): ExportImport {
  const rows = parseCsv(text);
  if (rows.length < 2) throw new Error('That file looks empty.');
  const head = rows[0].map((h) => h.trim().toLowerCase());
  const col = (...names: string[]) => { for (const n of names) { const i = head.findIndex((h) => h === n || h.startsWith(n + ' (')); if (i >= 0) return i; } return -1; };
  const hevy = col('exercise_title') >= 0;
  const strong = col('exercise name') >= 0;
  if (!hevy && !strong) throw new Error("This doesn't look like a Strong or Hevy export. In Strong: Settings → Export data. In Hevy: Settings → Export & import data → Export workouts.");

  const C = hevy ? {
    name: col('title'), start: col('start_time'), end: col('end_time'), ex: col('exercise_title'), setType: col('set_type'),
    kg: col('weight_kg'), lb: col('weight_lbs'), reps: col('reps'), secs: col('duration_seconds'), km: col('distance_km'), mi: col('distance_miles'), dur: -1, unit: -1, order: -1, meters: -1,
  } : {
    name: col('workout name'), start: col('date'), end: -1, ex: col('exercise name'), setType: -1, order: col('set order'),
    kg: col('weight (kg)'), lb: col('weight (lbs)', 'weight (lb)'), reps: col('reps'), secs: col('seconds', 'duration (sec)'), km: col('distance (km)'), mi: col('distance (mi)'),
    meters: col('distance (meters)', 'distance (m)'), dur: col('duration', 'duration (sec)'), unit: col('weight unit'),
  };
  const plainWeight = !hevy && C.kg < 0 && C.lb < 0 ? head.indexOf('weight') : -1;
  const plainDistance = !hevy && C.km < 0 && C.mi < 0 && C.meters < 0 ? head.indexOf('distance') : -1;
  const unitGuessed = plainWeight >= 0 && C.unit < 0;

  const byKey = new Map<string, ImportedWorkout>();
  const order: ImportedWorkout[] = [];
  for (const r of rows.slice(1)) {
    const exName = r[C.ex]?.trim();
    const st = parseStamp(r[C.start] ?? '');
    if (!exName || !st) continue;
    // Strong writes "Rest Timer" rows and set order letters: W warm-up, D drop set, F failure
    const orderVal = C.order >= 0 ? (r[C.order] ?? '').trim() : '';
    if (/rest/i.test(orderVal)) continue;
    const type = C.setType >= 0 ? (r[C.setType] ?? '').trim().toLowerCase() : '';
    const warmup = orderVal.toUpperCase() === 'W' || type === 'warmup';
    const drop = orderVal.toUpperCase() === 'D' || type === 'dropset';
    let weight: number | null = null;
    if (C.kg >= 0) weight = num(r[C.kg]);
    else if (C.lb >= 0) { const v = num(r[C.lb]); weight = v == null ? null : v * LB; }
    else if (plainWeight >= 0) {
      const v = num(r[plainWeight]);
      const unit = C.unit >= 0 ? (r[C.unit] ?? '') : lbs ? 'lbs' : 'kg';
      weight = v == null ? null : /lb/i.test(unit) ? v * LB : v;
    }
    if (weight != null) weight = weight <= 0 ? null : Math.round(weight * 4) / 4;
    const reps = num(r[C.reps]);
    const secs = C.secs >= 0 ? num(r[C.secs]) : null;
    let km: number | null = null;
    if (C.km >= 0) km = num(r[C.km]);
    else if (C.mi >= 0) { const v = num(r[C.mi]); km = v == null ? null : v * 1.609344; }
    else if (C.meters >= 0) { const v = num(r[C.meters]); km = v == null ? null : v / 1000; }
    else if (plainDistance >= 0) km = num(r[plainDistance]);
    const title = (r[C.name] ?? '').trim() || 'Workout';
    const key = `${st.date}T${st.time}|${title}`;
    let w = byKey.get(key);
    if (!w) {
      const endSt = C.end >= 0 ? parseStamp(r[C.end] ?? '') : null;
      let durationMin = C.dur >= 0 ? durationMinutes(r[C.dur]) : null;
      if (endSt) durationMin = Math.max(0, Math.round((Date.parse(`${endSt.date}T${endSt.time}:00Z`) - Date.parse(`${st.date}T${st.time}:00Z`)) / 60000));
      w = { key, name: title, date: st.date, start: `${st.date}T${st.time}`, end: endSt ? `${endSt.date}T${endSt.time}` : null, durationMin, exercises: [] };
      byKey.set(key, w); order.push(w);
    }
    let ex = w.exercises.find((e) => e.name === exName);
    if (!ex) { ex = { name: exName, sets: [] }; w.exercises.push(ex); }
    ex.sets.push({ weightKg: weight, reps: reps && reps > 0 ? Math.round(reps) : null, seconds: secs && secs > 0 ? Math.round(secs) : null, distanceKm: km && km > 0 ? km : null, warmup, drop });
  }
  order.sort((a, b) => a.start.localeCompare(b.start));
  return { source: hevy ? 'Hevy' : 'Strong', workouts: order, unitGuessed };
}

const CARDIO = /\b(run|running|walk|walking|jog|treadmill|cycling|bike|elliptical|rowing machine|row(ing)? \(machine\)|hike|hiking|stair|cardio|swim)/i;
const isCardio = (e: ImportedWorkout['exercises'][number]) => CARDIO.test(e.name) && e.sets.every((s) => s.weightKg == null && s.reps == null);

/** Imported workouts as sessions for History, levels and records. Ids are stable, so importing twice doesn't duplicate. */
export function workoutsToSessions(ws: ImportedWorkout[], source: string): Session[] {
  const out: Session[] = [];
  for (const w of ws) {
    const lifting = w.exercises.filter((e) => !isCardio(e));
    const cardio = w.exercises.filter(isCardio);
    const startedAt = new Date(w.start).toISOString();
    const finishedAt = w.durationMin != null ? new Date(new Date(w.start).getTime() + w.durationMin * 60000).toISOString() : startedAt;
    const id = `imp-${source.toLowerCase()}-${w.key.replace(/[^\w-]+/g, '_')}`;
    if (lifting.length) {
      const sets: SetLog[] = [];
      for (const e of lifting) {
        const name = normalizeName(e.name);
        const exId = `imp-${name.toLowerCase().replace(/\W+/g, '-')}`;
        e.sets.filter((s) => !s.warmup && (s.reps != null || s.seconds != null)).forEach((s, i) => sets.push({ exerciseId: exId, name, setIndex: i, reps: s.reps, seconds: s.reps == null ? s.seconds : null, weightKg: s.weightKg }));
      }
      if (sets.length) out.push({ id, date: w.date, dayId: null, dayName: w.name, kind: sets.some((s) => s.weightKg != null) ? 'strength' : 'bodyweight', startedAt, finishedAt, completed: true, sets, walkMinutes: null, plannedSets: sets.length });
    }
    if (cardio.length) {
      const secs = cardio.reduce((a, e) => a + e.sets.reduce((b, s) => b + (s.seconds ?? 0), 0), 0);
      const minutes = secs > 0 ? Math.round(secs / 60) : lifting.length ? null : w.durationMin;
      if (minutes && minutes >= 5) out.push({ id: id + '-cardio', date: w.date, dayId: null, dayName: cardio[0].name, kind: 'walk', startedAt, finishedAt, completed: true, sets: [], walkMinutes: minutes, plannedSets: 0 });
    }
  }
  return out;
}

const mode = (xs: number[]) => { const c = new Map<number, number>(); for (const x of xs) c.set(x, (c.get(x) ?? 0) + 1); return [...c.entries()].sort((a, b) => b[1] - a[1] || b[0] - a[0])[0]?.[0] ?? null; };

/**
 * Build a plan from your recent workouts: each routine you did in the last 6 weeks of the file
 * becomes a plan day, using the latest time you did it, on the weekdays you usually did it.
 */
export function planFromWorkouts(ws: ImportedWorkout[], profile: Profile): Plan {
  const o = genOptions(profile);
  if (!ws.length) return { days: [], schedule: Array.from({ length: 7 }, () => []), autoProgress: true, startedAt: new Date().toISOString() };
  const last = ws[ws.length - 1].date;
  const from = new Date(Date.parse(last + 'T12:00:00Z') - 42 * 86_400_000).toISOString().slice(0, 10);
  const recent = ws.filter((w) => w.date >= from && w.exercises.some((e) => !isCardio(e)));
  const weeks = Math.max(1, Math.min(6, Math.ceil((Date.parse(last) - Date.parse(recent[0]?.date ?? last)) / (7 * 86_400_000)) || 1));
  const groups = new Map<string, ImportedWorkout[]>();
  for (const w of recent) groups.set(w.name, [...(groups.get(w.name) ?? []), w]);
  const ranked = [...groups.entries()].sort((a, b) => b[1].length - a[1].length).slice(0, 6);
  const days: { day: PlanDay; weekdays: number[] }[] = [];
  for (const [name, list] of ranked) {
    const latest = list[list.length - 1];
    const exercises = latest.exercises.filter((e) => !isCardio(e)).map((e) => {
      const work = e.sets.filter((s) => !s.warmup && !s.drop);
      const use = work.length ? work : e.sets;
      const nm = normalizeName(e.name);
      const timed = use.every((s) => s.reps == null && s.seconds != null);
      const weights = use.map((s) => s.weightKg).filter((x): x is number => x != null);
      return planExercise(nm, o, use.length,
        timed ? null : mode(use.map((s) => s.reps).filter((x): x is number => x != null)) ?? 10,
        timed ? mode(use.map((s) => s.seconds!)) : null,
        weights.length ? Math.max(...weights) : null);
    }).filter((e) => e.name);
    if (!exercises.length) continue;
    // weekdays you usually did it
    const counts = Array(7).fill(0);
    for (const w of list) { const wd = (new Date(w.date + 'T12:00:00Z').getUTCDay() + 6) % 7; counts[wd]++; }
    const perWeek = Math.max(1, Math.min(3, Math.round(list.length / weeks)));
    const weekdays = counts.map((c, i) => [c, i]).filter(([c]) => c > 0).sort((a, b) => b[0] - a[0]).slice(0, perWeek).map(([, i]) => i);
    days.push({ day: { id: uid(), name, kind: kindOf(exercises), exercises, walkMinutes: null }, weekdays });
  }
  return { days: days.map((d) => d.day), schedule: schedule(days), autoProgress: true, startedAt: new Date().toISOString() };
}
