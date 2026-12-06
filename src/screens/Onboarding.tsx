import { useState } from 'preact/hooks';
import { useStore } from '../store';
import { PROTEIN_PER_KG } from '../engine';
import type { Goal, Profile } from '../types';
import { addDays, today } from '../dates';

export const DEFAULT_REMINDERS: Profile['reminders'] = {
  sleep: { enabled: true, time: '08:00' },
  workout: { enabled: true, time: '18:00' },
  walk: { enabled: true, time: '19:00' },
  protein: { enabled: true, time: '21:00' },
  recap: { enabled: true, time: '20:00' },
};
const GOALS: { id: Goal; label: string }[] = [
  { id: 'muscle', label: 'Build muscle' }, { id: 'fitter', label: 'Get fitter' }, { id: 'fat', label: 'Lose fat' }, { id: 'ski', label: 'Ski prep' },
];

export function ProfileForm({ initial, onSave, cta }: { initial?: Profile; onSave: (p: Profile) => void; cta: string }) {
  const [name, setName] = useState(initial?.name ?? '');
  const [weight, setWeight] = useState(initial ? String(initial.weightKg) : '');
  const [height, setHeight] = useState(initial?.heightCm ? String(initial.heightCm) : '');
  const [age, setAge] = useState(initial?.age ? String(initial.age) : '');
  const [goal, setGoal] = useState<Goal>(initial?.goal ?? 'muscle');
  const [perKg, setPerKg] = useState(initial?.proteinPerKg ?? PROTEIN_PER_KG.muscle);
  const [goalDate, setGoalDate] = useState(initial?.goalDate ?? addDays(today(), 49));
  const [sleepTime, setSleepTime] = useState(initial?.reminders.sleep.time ?? '08:00');
  const w = parseFloat(weight.replace(',', '.'));
  const valid = name.trim() && w >= 30 && w <= 300;
  const target = valid ? Math.round(w * perKg) : null;

  const pickGoal = (g: Goal) => { setGoal(g); setPerKg(PROTEIN_PER_KG[g]); };
  const save = () => {
    if (!valid) return;
    const reminders = initial?.reminders ?? DEFAULT_REMINDERS;
    onSave({
      ...initial,
      goalDate: goal === 'ski' ? goalDate : initial?.goalDate,
      name: name.trim(), weightKg: w, heightCm: parseInt(height) || null, age: parseInt(age) || null, goal, proteinPerKg: perKg,
      sleepTargetH: initial?.sleepTargetH ?? 7, reminders: { ...reminders, sleep: { ...reminders.sleep, time: sleepTime } },
      theme: initial?.theme ?? 'night', createdAt: initial?.createdAt ?? new Date().toISOString(),
    });
  };

  return (
    <>
      <div><label for="nm">Name</label><input id="nm" value={name} onInput={(e) => setName(e.currentTarget.value)} autocomplete="given-name" /></div>
      <div class="grid3">
        <div><label for="wt">Weight (kg)</label><input id="wt" inputMode="decimal" value={weight} onInput={(e) => setWeight(e.currentTarget.value)} /></div>
        <div><label for="ht">Height (cm)</label><input id="ht" inputMode="numeric" value={height} onInput={(e) => setHeight(e.currentTarget.value)} /></div>
        <div><label for="ag">Age</label><input id="ag" inputMode="numeric" value={age} onInput={(e) => setAge(e.currentTarget.value)} /></div>
      </div>
      <div>
        <label>Main goal</label>
        <div class="row" style={{ gap: 6, flexWrap: 'wrap', justifyContent: 'flex-start' }}>
          {GOALS.map((g) => <button type="button" class={`chip ${goal === g.id ? 'on' : ''}`} aria-pressed={goal === g.id} onClick={() => pickGoal(g.id)}>{g.label}</button>)}
        </div>
      </div>
      {goal === 'ski' && <div><label for="gd">Ski trip date</label><input id="gd" type="date" value={goalDate} onInput={(e) => setGoalDate(e.currentTarget.value)} /></div>}
      <div class="stripes" style={{ background: 'repeating-linear-gradient(135deg, var(--accent) 0 8px, var(--focus) 8px 16px)' }}>
        <div class="card col">
          <span class="small muted" style={{ letterSpacing: 1 }}>YOUR DAILY PROTEIN TARGET</span>
          <span class="big" style={{ fontSize: 48 }}>{target != null ? `${target} g` : '— g'}</span>
          <span class="small soft">{perKg} g per kg{valid ? ` × ${w} kg` : ''}. The recommended range for people who train is 1.4–2.0 g per kg.</span>
          <div class="row" style={{ gap: 8 }}>
            <button type="button" class="step" style={{ width: 44, height: 40 }} aria-label="Less protein per kg" onClick={() => setPerKg(Math.max(1.2, Math.round((perKg - 0.1) * 10) / 10))}>−</button>
            <span class="small muted" style={{ flex: 1, textAlign: 'center' }}>Adjust g per kg</span>
            <button type="button" class="step" style={{ width: 44, height: 40 }} aria-label="More protein per kg" onClick={() => setPerKg(Math.min(2.4, Math.round((perKg + 0.1) * 10) / 10))}>+</button>
          </div>
        </div>
      </div>
      <div><label for="wk">Morning sleep check</label><input id="wk" type="time" value={sleepTime} onInput={(e) => setSleepTime(e.currentTarget.value)} /></div>
      <button type="button" class="btn" disabled={!valid} onClick={save}>{cta}</button>
    </>
  );
}

export function Onboarding() {
  const { actions } = useStore();
  return (
    <div class="screen">
      <div class="grid2" style={{ gap: 6 }}><div class="bar"><div style={{ width: '100%' }} /></div><div class="bar" /></div>
      <div class="col" style={{ gap: 4 }}>
        <span class="small muted" style={{ letterSpacing: 1 }}>STEP 1 OF 2</span>
        <h1>About you</h1>
        <span class="small soft">Stays on this phone. Used to set your targets.</span>
      </div>
      <ProfileForm cta="Next: your plan" onSave={(p) => actions.saveProfile(p)} />
    </div>
  );
}
