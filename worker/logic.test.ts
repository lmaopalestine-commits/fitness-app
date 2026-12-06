import { describe, it, expect } from 'vitest';
import { cleanConfig, dueReminders, localSlot, validSubscription } from './logic';

const base = {
  tz: 'Asia/Jerusalem',
  reminders: { sleep: { enabled: true, time: '08:00' }, workout: { enabled: true, time: '18:00' }, walk: { enabled: true, time: '19:00' }, protein: { enabled: true, time: '21:00' }, recap: { enabled: true, time: '20:00' } },
  schedule: [{ workout: true, walk: false }, { workout: false, walk: true }, { workout: true, walk: false }, { workout: false, walk: true }, { workout: true, walk: false }, { workout: false, walk: false }, { workout: false, walk: false }],
  proteinTarget: 144,
  status: { date: '2026-12-07', sleep: false, workout: false, walk: false, protein: false },
};
// 2026-12-07 is a Monday. Jerusalem is UTC+2 in December.
const at = (local: string) => Date.parse(`${local}:00+02:00`);

describe('reminder timing', () => {
  it('computes local slot', () => {
    expect(localSlot(at('2026-12-07T08:07'), 'Asia/Jerusalem')).toEqual({ date: '2026-12-07', weekday: 0, slot: '08:00' });
  });
  it('sends morning sleep check only if not logged', () => {
    expect(dueReminders(base, at('2026-12-07T08:00'))).toEqual(['sleep']);
    expect(dueReminders({ ...base, status: { ...base.status, sleep: true } }, at('2026-12-07T08:00'))).toEqual([]);
  });
  it('yesterday\'s flags do not block today', () => {
    expect(dueReminders({ ...base, status: { ...base.status, date: '2026-12-06', sleep: true } }, at('2026-12-07T08:00'))).toEqual(['sleep']);
  });
  it('workout check only on workout days', () => {
    expect(dueReminders(base, at('2026-12-07T18:00'))).toEqual(['workout']);
    expect(dueReminders(base, at('2026-12-08T18:00'))).toEqual([]);
    expect(dueReminders(base, at('2026-12-08T19:00'))).toEqual(['walk']);
  });
  it('recap only on Sunday', () => {
    expect(dueReminders(base, at('2026-12-13T20:00'))).toEqual(['recap']);
    expect(dueReminders(base, at('2026-12-12T20:00'))).toEqual([]);
  });
  it('rounds odd reminder times to the 15-minute slot', () => {
    const d = { ...base, reminders: { ...base.reminders, protein: { enabled: true, time: '21:10' } } };
    expect(dueReminders(d, at('2026-12-07T21:00'))).toEqual(['protein']);
  });
});

describe('validation', () => {
  it('only accepts real push services', () => {
    expect(validSubscription({ endpoint: 'https://web.push.apple.com/abc', keys: { p256dh: 'x', auth: 'y' } })).toBe(true);
    expect(validSubscription({ endpoint: 'https://evil.example.com/abc', keys: { p256dh: 'x', auth: 'y' } })).toBe(false);
    expect(validSubscription({ endpoint: 'http://web.push.apple.com/abc', keys: { p256dh: 'x', auth: 'y' } })).toBe(false);
  });
  it('rejects bad config and strips unknown fields', () => {
    expect(cleanConfig({ ...base, tz: 'Not/AZone' })).toBeNull();
    expect(cleanConfig({ ...base, reminders: { ...base.reminders, sleep: { enabled: true, time: '25:00' } } })).toBeNull();
    const c = cleanConfig({ ...base, name: 'Andy', extra: 1 }) as any;
    expect(c.name).toBeUndefined();
    expect(c.extra).toBeUndefined();
  });
});
