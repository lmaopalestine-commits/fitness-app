import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { Daily, Plan, Profile, Session, WeightEntry } from './types';

interface FitDB extends DBSchema {
  kv: { key: string; value: unknown };
  sessions: { key: string; value: Session; indexes: { date: string } };
  dailies: { key: string; value: Daily };
  weights: { key: string; value: WeightEntry };
}

let dbp: Promise<IDBPDatabase<FitDB>> | null = null;
function db() {
  dbp ??= openDB<FitDB>('fitness-app', 1, {
    upgrade(d) {
      d.createObjectStore('kv');
      const s = d.createObjectStore('sessions', { keyPath: 'id' });
      s.createIndex('date', 'date');
      d.createObjectStore('dailies', { keyPath: 'date' });
      d.createObjectStore('weights', { keyPath: 'date' });
    },
  });
  return dbp;
}

export async function getKV<T>(key: string): Promise<T | undefined> {
  return (await (await db()).get('kv', key)) as T | undefined;
}
export async function setKV(key: string, value: unknown) {
  await (await db()).put('kv', value, key);
}

export const getProfile = () => getKV<Profile>('profile');
export const saveProfile = (p: Profile) => setKV('profile', p);
export const getPlan = () => getKV<Plan>('plan');
export const savePlan = (p: Plan) => setKV('plan', p);

export async function allSessions() { return (await db()).getAll('sessions'); }
export async function saveSession(s: Session) { await (await db()).put('sessions', s); }
export async function saveSessions(list: Session[]) {
  const tx = (await db()).transaction('sessions', 'readwrite');
  await Promise.all([...list.map((s) => tx.store.put(s)), tx.done]);
}
export async function deleteSession(id: string) { await (await db()).delete('sessions', id); }

export async function allDailies() { return (await db()).getAll('dailies'); }
export async function getDaily(date: string): Promise<Daily> {
  return (await (await db()).get('dailies', date)) ?? { date, proteinG: 0, sleepH: null };
}
export async function saveDaily(d: Daily) { await (await db()).put('dailies', d); }

export async function allWeights() { return (await db()).getAll('weights'); }
export async function saveWeight(w: WeightEntry) { await (await db()).put('weights', w); }

/* ---------- Backup ---------- */
export async function exportAll() {
  const d = await db();
  const kvKeys = await d.getAllKeys('kv');
  const kv: Record<string, unknown> = {};
  for (const k of kvKeys) kv[k] = await d.get('kv', k);
  return {
    app: 'fitness-app', version: 1, exportedAt: new Date().toISOString(),
    kv, sessions: await d.getAll('sessions'), dailies: await d.getAll('dailies'), weights: await d.getAll('weights'),
  };
}
export async function importAll(data: Awaited<ReturnType<typeof exportAll>>) {
  if (data?.app !== 'fitness-app') throw new Error('This file is not a Fitness App backup.');
  const d = await db();
  const tx = d.transaction(['kv', 'sessions', 'dailies', 'weights'], 'readwrite');
  await Promise.all([tx.objectStore('kv').clear(), tx.objectStore('sessions').clear(), tx.objectStore('dailies').clear(), tx.objectStore('weights').clear()]);
  for (const [k, v] of Object.entries(data.kv ?? {})) await tx.objectStore('kv').put(v, k);
  for (const s of data.sessions ?? []) await tx.objectStore('sessions').put(s);
  for (const x of data.dailies ?? []) await tx.objectStore('dailies').put(x);
  for (const w of data.weights ?? []) await tx.objectStore('weights').put(w);
  await tx.done;
}
