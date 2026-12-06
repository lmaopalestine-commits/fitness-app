import { useEffect, useState } from 'preact/hooks';
import { StoreProvider, useStore } from './store';
import { getKV } from './db';
import { today } from './dates';
import { THEMES, plannedForDate } from './engine';
import { uid } from './templates';
import { Icon } from './ui';
import { Onboarding } from './screens/Onboarding';
import { PlanSetup } from './screens/PlanSetup';
import { Today } from './screens/Today';
import { PlanScreen } from './screens/Plan';
import { Missions } from './screens/Missions';
import { History } from './screens/History';
import { Settings } from './screens/Settings';
import { Workout, newWorkout, type ActiveWorkout } from './screens/Workout';
import { CheckIn } from './screens/Sheets';
import { LevelUpOverlay } from './screens/LevelUp';

type Tab = 'today' | 'plan' | 'missions' | 'history' | 'settings';
const TABS: { id: Tab; label: string; icon: any }[] = [
  { id: 'today', label: 'Today', icon: 'today' }, { id: 'plan', label: 'Plan', icon: 'plan' },
  { id: 'missions', label: 'Missions', icon: 'flag' }, { id: 'history', label: 'History', icon: 'chart' },
  { id: 'settings', label: 'Settings', icon: 'gear' },
];

function readCheckin(): string | null {
  const q = new URLSearchParams(location.search).get('checkin');
  if (q) history.replaceState(null, '', '/');
  return q;
}

function Shell() {
  const { data, actions, toast } = useStore();
  const [tab, setTab] = useState<Tab>('today');
  const [workout, setWorkout] = useState<ActiveWorkout | null>(null);
  const [checkin, setCheckin] = useState<string | null>(readCheckin);

  useEffect(() => { getKV<ActiveWorkout | null>('activeWorkout').then((w) => w && setWorkout(w)); }, []);
  // Notification taps while the app is already open
  useEffect(() => {
    const onMsg = (e: MessageEvent) => { if (e.data?.type === 'checkin') setCheckin(e.data.kind); };
    navigator.serviceWorker?.addEventListener('message', onMsg);
    return () => navigator.serviceWorker?.removeEventListener('message', onMsg);
  }, []);
  useEffect(() => {
    const th = THEMES.find((t) => t.id === data.profile?.theme) ?? THEMES[0];
    document.documentElement.style.setProperty('--accent', th.accent);
  }, [data.profile?.theme]);
  useEffect(() => { window.scrollTo(0, 0); }, [tab]);

  if (!data.loaded) return null;
  if (!data.profile) return <Onboarding />;
  if (!data.plan) return <PlanSetup onDone={() => setTab('plan')} />;

  const quickDone = async () => {
    const day = plannedForDate(data.plan!, today()).find((d) => d.kind !== 'walk');
    if (!day) return false;
    const t = new Date().toISOString();
    const sets = day.exercises.flatMap((e) => Array.from({ length: e.sets }, (_, i) => ({ exerciseId: e.id, name: e.name, setIndex: i, reps: e.reps, seconds: e.seconds, weightKg: e.weightKg })));
    await actions.finishSession({ id: uid(), date: today(), dayId: day.id, dayName: day.name, kind: day.kind, startedAt: t, finishedAt: t, completed: true, sets, walkMinutes: null, plannedSets: sets.length });
    return true;
  };

  return (
    <div class="app">
      {tab === 'today' && <Today onStart={(d) => setWorkout(newWorkout(d))} />}
      {tab === 'plan' && <PlanScreen />}
      {tab === 'missions' && <Missions />}
      {tab === 'history' && <History />}
      {tab === 'settings' && <Settings />}
      <nav class="nav" aria-label="Main">
        {TABS.map((t) => (
          <button type="button" class={tab === t.id ? 'on' : ''} aria-current={tab === t.id ? 'page' : undefined} onClick={() => setTab(t.id)}>
            <Icon name={t.icon} size={22} />{t.label}
          </button>
        ))}
      </nav>
      {workout && <Workout initial={workout} onClose={() => setWorkout(null)} />}
      {checkin && !workout && <CheckIn kind={checkin} onClose={() => setCheckin(null)} onQuickDone={quickDone} />}
      <LevelUpOverlay />
      {toast && <div class="toast" role="status">{toast}</div>}
    </div>
  );
}

export function App() {
  return <StoreProvider><Shell /></StoreProvider>;
}
