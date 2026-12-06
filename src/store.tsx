import { createContext, type ComponentChildren } from 'preact';
import { useCallback, useContext, useEffect, useMemo, useState } from 'preact/hooks';
import * as db from './db';
import * as E from './engine';
import { today } from './dates';
import type { Daily, Plan, Profile, Session, WeightEntry } from './types';
import { syncDevice } from './push';
import { uid } from './templates';

export interface Data {
  loaded: boolean;
  profile?: Profile;
  plan?: Plan;
  sessions: Session[];
  dailies: Daily[];
  weights: WeightEntry[];
}
export interface LevelUp { stat: E.StatKey; level: number; score: number }

function useStoreImpl() {
  const [data, setData] = useState<Data>({ loaded: false, sessions: [], dailies: [], weights: [] });
  const [toast, setToast] = useState<string | null>(null);
  const [levelUp, setLevelUp] = useState<LevelUp | null>(null);
  const [now, setNow] = useState(() => new Date());

  const load = useCallback(async (): Promise<Data> => {
    const [profile, plan, sessions, dailies, weights] = await Promise.all([db.getProfile(), db.getPlan(), db.allSessions(), db.allDailies(), db.allWeights()]);
    const d = { loaded: true, profile, plan, sessions, dailies, weights };
    setData(d);
    setNow(new Date());
    return d;
  }, []);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 60_000); return () => clearInterval(t); }, []);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 3500); return () => clearTimeout(t); }, [toast]);

  /** Run a change, reload, detect level-ups, and sync reminder flags. */
  const change = useCallback(async (fn: () => Promise<unknown>) => {
    const before = data.profile ? E.computeStats(data.sessions, data.dailies, data.profile, today()) : null;
    await fn();
    const d = await load();
    if (before && d.profile) {
      const after = E.computeStats(d.sessions, d.dailies, d.profile, today());
      const up = after.find((a, i) => a.level > before[i].level);
      if (up) setLevelUp({ stat: up.key, level: up.level, score: up.score });
    }
    syncDevice(d).catch(() => {});
    return d;
  }, [data, load]);

  const actions = useMemo(() => ({
    reload: load,
    toast: setToast,
    dismissLevelUp: () => setLevelUp(null),
    saveProfile: (p: Profile) => change(async () => {
      await db.saveProfile(p);
      await db.saveWeight({ date: today(), kg: p.weightKg });
    }),
    savePlan: (p: Plan) => change(() => db.savePlan(p)),
    addProtein: (g: number, date = today()) => change(async () => {
      const d = await db.getDaily(date);
      await db.saveDaily({ ...d, proteinG: Math.max(0, d.proteinG + g) });
    }),
    setProtein: (g: number, date = today()) => change(async () => {
      const d = await db.getDaily(date);
      await db.saveDaily({ ...d, proteinG: Math.max(0, g) });
    }),
    setSleep: (h: number, date = today()) => change(async () => {
      const d = await db.getDaily(date);
      await db.saveDaily({ ...d, sleepH: h });
    }),
    /** Save a finished (or abandoned) workout. Applies auto-progress to the plan. */
    finishSession: async (s: Session): Promise<string[]> => {
      let notes: string[] = [];
      await change(async () => {
        await db.saveSession(s);
        const plan = await db.getPlan();
        if (s.completed && plan?.autoProgress && s.dayId) {
          const day = plan.days.find((d) => d.id === s.dayId);
          if (day && day.kind !== 'walk') {
            const r = E.progressExercises(day.exercises, s);
            notes = r.notes;
            if (notes.length) await db.savePlan({ ...plan, days: plan.days.map((d) => (d.id === day.id ? { ...d, exercises: r.exercises } : d)) });
          }
        }
      });
      return notes;
    },
    logWalk: (minutes: number, dayId: string | null = null, dayName = 'Walk') => change(async () => {
      const t = new Date().toISOString();
      await db.saveSession({ id: uid(), date: today(), dayId, dayName, kind: 'walk', startedAt: t, finishedAt: t, completed: true, sets: [], walkMinutes: minutes, plannedSets: 0 });
    }),
    deleteSession: (id: string) => change(() => db.deleteSession(id)),
    /** Add workouts from another app. Same ids overwrite, so re-importing is safe. */
    importSessions: (list: Session[]) => change(() => db.saveSessions(list)),
    importBackup: (json: any) => change(() => db.importAll(json)),
  }), [change, load]);

  return { data, actions, toast, levelUp, now };
}

type Store = ReturnType<typeof useStoreImpl>;
const Ctx = createContext<Store | null>(null);
export function StoreProvider({ children }: { children: ComponentChildren }) {
  const s = useStoreImpl();
  return <Ctx.Provider value={s}>{children}</Ctx.Provider>;
}
export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error('no store');
  return s;
}
