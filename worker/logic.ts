export type Kind = 'sleep' | 'workout' | 'walk' | 'protein' | 'recap';
export interface Device {
  id: string;
  subscription: { endpoint: string; expirationTime?: number | null; keys: { p256dh: string; auth: string } };
  tz: string;
  reminders: Record<Kind, { enabled: boolean; time: string }>;
  schedule: { workout: boolean; walk: boolean }[]; // Mon..Sun
  proteinTarget: number;
  status: { date: string; sleep: boolean; workout: boolean; walk: boolean; protein: boolean };
  updatedAt: number;
}

const KINDS: Kind[] = ['sleep', 'workout', 'walk', 'protein', 'recap'];
const ID_RE = /^[A-Za-z0-9_-]{40,64}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const PUSH_HOSTS = ['web.push.apple.com', 'fcm.googleapis.com', 'updates.push.services.mozilla.com', 'push.services.mozilla.com', 'notify.windows.com'];

export function validId(id: unknown): id is string { return typeof id === 'string' && ID_RE.test(id); }

export function validSubscription(s: any): s is Device['subscription'] {
  if (!s || typeof s.endpoint !== 'string' || !s.keys || typeof s.keys.p256dh !== 'string' || typeof s.keys.auth !== 'string') return false;
  try {
    const u = new URL(s.endpoint);
    return u.protocol === 'https:' && PUSH_HOSTS.some((h) => u.hostname === h || u.hostname.endsWith('.' + h));
  } catch { return false; }
}

/** Keep only the fields we expect, with safe types. Returns null if invalid. */
export function cleanConfig(b: any): Omit<Device, 'id' | 'subscription' | 'updatedAt'> | null {
  try {
    if (typeof b.tz !== 'string' || b.tz.length > 64) return null;
    new Intl.DateTimeFormat('en-US', { timeZone: b.tz });
    const reminders = {} as Device['reminders'];
    for (const k of KINDS) {
      const r = b.reminders?.[k];
      if (!r || typeof r.enabled !== 'boolean' || !TIME_RE.test(r.time)) return null;
      reminders[k] = { enabled: r.enabled, time: r.time };
    }
    if (!Array.isArray(b.schedule) || b.schedule.length !== 7) return null;
    const schedule = b.schedule.map((d: any) => ({ workout: !!d?.workout, walk: !!d?.walk }));
    const proteinTarget = Math.max(0, Math.min(1000, Math.round(Number(b.proteinTarget) || 0)));
    const s = b.status;
    if (!s || !DATE_RE.test(s.date)) return null;
    const status = { date: s.date, sleep: !!s.sleep, workout: !!s.workout, walk: !!s.walk, protein: !!s.protein };
    return { tz: b.tz, reminders, schedule, proteinTarget, status };
  } catch { return null; }
}

/** Local date, weekday (0 = Monday) and 15-minute slot "HH:MM" for a time zone. */
export function localSlot(ms: number, tz: string) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', {
    timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', weekday: 'short', hourCycle: 'h23',
  }).formatToParts(new Date(ms)).map((p) => [p.type, p.value]));
  const wd = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(parts.weekday);
  const min = Math.floor(Number(parts.minute) / 15) * 15;
  return { date: `${parts.year}-${parts.month}-${parts.day}`, weekday: wd, slot: `${parts.hour}:${String(min).padStart(2, '0')}` };
}
const toSlot = (t: string) => { const [h, m] = t.split(':'); return `${h}:${String(Math.floor(Number(m) / 15) * 15).padStart(2, '0')}`; };

/** Which reminders are due for this device at this moment (cron runs every 15 min). */
export function dueReminders(d: Pick<Device, 'tz' | 'reminders' | 'schedule' | 'status'>, ms: number): Kind[] {
  const { date, weekday, slot } = localSlot(ms, d.tz);
  const st = d.status.date === date ? d.status : { sleep: false, workout: false, walk: false, protein: false };
  const out: Kind[] = [];
  for (const k of KINDS) {
    const r = d.reminders[k];
    if (!r.enabled || toSlot(r.time) !== slot) continue;
    if (k === 'sleep' && st.sleep) continue;
    if (k === 'workout' && (!d.schedule[weekday]?.workout || st.workout)) continue;
    if (k === 'walk' && (!d.schedule[weekday]?.walk || st.walk)) continue;
    if (k === 'protein' && st.protein) continue;
    if (k === 'recap' && weekday !== 6) continue;
    out.push(k);
  }
  return out;
}

export function message(k: Kind | 'test', proteinTarget: number) {
  switch (k) {
    case 'sleep': return { title: 'Good morning', body: 'How long did you sleep? Tap to log it.', kind: 'sleep' };
    case 'workout': return { title: 'Workout check', body: "Did you do today's workout? Tap to answer.", kind: 'workout' };
    case 'walk': return { title: 'Walk check', body: 'Did you do your planned walk?', kind: 'walk' };
    case 'protein': return { title: 'Protein check', body: `Did you hit ${proteinTarget} g protein today?`, kind: 'protein' };
    case 'recap': return { title: 'Weekly recap', body: 'See how your week went and which missions you finished.', kind: 'open' };
    default: return { title: 'Fitness App', body: 'Reminders are working.', kind: 'open' };
  }
}
