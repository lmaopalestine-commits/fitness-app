import { getKV, setKV } from './db';
import { today } from './dates';
import * as E from './engine';
import type { Data } from './store';

/** Privacy: the server only ever receives a random device id, the push address, the time zone,
 *  reminder times, which weekdays have a workout/walk, the protein target number, and today's done/not-done flags. */

function b64url(bytes: Uint8Array) {
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function fromB64url(s: string) {
  const b = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4));
  return Uint8Array.from(b, (c) => c.charCodeAt(0));
}
export async function deviceId(): Promise<string> {
  let id = await getKV<string>('deviceId');
  if (!id) { id = b64url(crypto.getRandomValues(new Uint8Array(32))); await setKV('deviceId', id); }
  return id;
}
export const pushSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
export const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone === true;
export const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent);
export async function pushEnabled() { return (await getKV<boolean>('pushEnabled')) === true; }

function payload(d: Data) {
  const p = d.profile!, plan = d.plan;
  const date = today();
  const schedule = Array.from({ length: 7 }, (_, wd) => {
    const days = (plan?.schedule[wd] ?? []).map((id) => plan!.days.find((x) => x.id === id)).filter(Boolean);
    return { workout: days.some((x) => x!.kind !== 'walk'), walk: days.some((x) => x!.kind === 'walk') };
  });
  const daily = d.dailies.find((x) => x.date === date);
  const doneToday = d.sessions.filter((s) => s.date === date && s.completed);
  return {
    tz: Intl.DateTimeFormat().resolvedOptions().timeZone,
    reminders: p.reminders,
    schedule,
    proteinTarget: E.proteinTarget(p),
    status: {
      date,
      sleep: daily?.sleepH != null,
      workout: doneToday.some((s) => s.kind !== 'walk'),
      walk: doneToday.some((s) => s.kind === 'walk'),
      protein: (daily?.proteinG ?? 0) >= E.proteinTarget(p),
    },
  };
}

export async function enablePush(d: Data): Promise<void> {
  if (!pushSupported()) throw new Error(isIOS() && !isStandalone() ? 'Add the app to your Home Screen first, then open it from there.' : 'This browser does not support notifications.');
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') throw new Error('Notifications are blocked. Allow them in iPhone Settings > Notifications > Fitness App.');
  const { publicKey } = await (await fetch('/api/vapid')).json();
  const reg = await navigator.serviceWorker.ready;
  const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: fromB64url(publicKey) }));
  const res = await fetch('/api/device', {
    method: 'PUT', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ id: await deviceId(), subscription: sub.toJSON(), ...payload(d) }),
  });
  if (!res.ok) throw new Error('Could not reach the reminder server. Try again later.');
  await setKV('pushEnabled', true);
}

export async function disablePush(): Promise<void> {
  await setKV('pushEnabled', false);
  try {
    const reg = await navigator.serviceWorker.ready;
    await (await reg.pushManager.getSubscription())?.unsubscribe();
  } catch { /* ignore */ }
  await fetch('/api/device', { method: 'DELETE', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: await deviceId() }) }).catch(() => {});
}

let timer: ReturnType<typeof setTimeout> | undefined;
/** Debounced: tell the reminder server what's already done today. */
export async function syncDevice(d: Data) {
  if (!d.profile || !(await pushEnabled())) return;
  clearTimeout(timer);
  timer = setTimeout(async () => {
    await fetch('/api/device', {
      method: 'PATCH', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ id: await deviceId(), ...payload(d) }),
    }).catch(() => {});
  }, 800);
}

export async function sendTestPush() {
  const res = await fetch('/api/test', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: await deviceId() }) });
  if (!res.ok) throw new Error('Test failed. Try turning reminders off and on.');
}
