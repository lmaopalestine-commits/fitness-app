import { useMemo, useState } from 'preact/hooks';
import { useStore } from '../store';
import { generatePlan, SPLIT_NAME, type Equipment, type Experience } from '../generator';
import { WEEKDAYS } from '../dates';
import { fmtTarget } from '../ui';
import type { Goal, Plan } from '../types';

const GOALS: [Goal, string][] = [['muscle', 'Build muscle'], ['fitter', 'Get fitter'], ['fat', 'Lose fat']];
const EQUIP: [Equipment, string][] = [['gym', 'Full gym'], ['dumbbells', 'Dumbbells at home'], ['park', 'Park with pull-up bar'], ['none', 'No equipment']];
const EXP: [Experience, string][] = [['new', 'New to lifting'], ['some', 'Some experience'], ['experienced', 'Experienced']];
const MINS = [30, 45, 60, 75];

function Chips<T extends string | number>({ items, value, onPick, cols = 2 }: { items: [T, string][]; value: T; onPick: (v: T) => void; cols?: number }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: `repeat(${cols}, minmax(0,1fr))`, gap: 6 }}>
      {items.map(([v, l]) => <button type="button" class={`chip ${value === v ? 'on' : ''}`} aria-pressed={value === v} style={{ height: 'auto', minHeight: 44, padding: '6px 10px' }} onClick={() => onPick(v)}>{l}</button>)}
    </div>
  );
}
function Count({ label, value, set, min, max }: { label: string; value: number; set: (n: number) => void; min: number; max: number }) {
  return (
    <div class="row">
      <span>{label}</span>
      <div class="row" style={{ gap: 10 }}>
        <button type="button" class="step" style={{ width: 44, height: 44 }} aria-label={`Fewer: ${label}`} onClick={() => set(Math.max(min, value - 1))}>−</button>
        <span class="display" style={{ fontSize: 28, minWidth: 24, textAlign: 'center' }}>{value}</span>
        <button type="button" class="step" style={{ width: 44, height: 44 }} aria-label={`More: ${label}`} onClick={() => set(Math.min(max, value + 1))}>+</button>
      </div>
    </div>
  );
}

/** Answer a few questions, preview the generated program, then use it. */
export function Generator({ onUse, onCancel, replacing }: { onUse: (p: Plan) => void; onCancel: () => void; replacing: boolean }) {
  const { data, actions } = useStore();
  const p = data.profile!;
  const [goal, setGoal] = useState<Goal>(p.goal);
  const [days, setDays] = useState(3);
  const [minutes, setMinutes] = useState(60);
  const [equipment, setEquipment] = useState<Equipment>(p.equipment ?? 'gym');
  const [experience, setExperience] = useState<Experience>(p.experience ?? 'new');
  const [walks, setWalks] = useState(p.goal === 'fat' ? 4 : p.goal === 'fitter' ? 3 : 2);
  const [seed, setSeed] = useState(() => Math.floor(Math.random() * 1e9));
  const [step, setStep] = useState<'ask' | 'preview'>('ask');
  const plan = useMemo(() => generatePlan({ goal, daysPerWeek: days, minutes, equipment, experience, walksPerWeek: walks, weightKg: p.weightKg, seed }),
    [goal, days, minutes, equipment, experience, walks, seed, p.weightKg]);

  const use = async () => {
    if (replacing && !confirm('Replace your current plan with this one? Your workout history stays.')) return;
    if (p.equipment !== equipment || p.experience !== experience || p.goal !== goal) await actions.saveProfile({ ...p, equipment, experience, goal });
    onUse(plan);
  };

  if (step === 'ask') return (
    <>
      <div class="card col" style={{ gap: 10 }}><span style={{ fontWeight: 600 }}>Goal</span><Chips items={GOALS} value={goal} onPick={setGoal} cols={3} /></div>
      <div class="card col" style={{ gap: 10 }}>
        <Count label="Workouts a week" value={days} set={setDays} min={1} max={6} />
        <Count label="Walks a week" value={walks} set={setWalks} min={0} max={6} />
      </div>
      <div class="card col" style={{ gap: 10 }}><span style={{ fontWeight: 600 }}>Time per workout</span><Chips items={MINS.map((m) => [m, `${m} min`] as [number, string])} value={minutes} onPick={setMinutes} cols={4} /></div>
      <div class="card col" style={{ gap: 10 }}><span style={{ fontWeight: 600 }}>Where you train</span><Chips items={EQUIP} value={equipment} onPick={setEquipment} /></div>
      <div class="card col" style={{ gap: 10 }}><span style={{ fontWeight: 600 }}>Experience</span><Chips items={EXP} value={experience} onPick={setExperience} cols={3} /></div>
      <button type="button" class="btn" onClick={() => setStep('preview')}>Build my plan</button>
      <button type="button" class="btn ghost" onClick={onCancel}>Cancel</button>
    </>
  );

  const workoutDays = plan.days.filter((d) => d.kind !== 'walk');
  const when = (id: string) => plan.schedule.map((ids, i) => (ids.includes(id) ? WEEKDAYS[i] : null)).filter(Boolean).join(', ');
  const walk = plan.days.find((d) => d.kind === 'walk');
  return (
    <>
      <div class="col" style={{ gap: 2 }}>
        <span class="display" style={{ fontSize: 22 }}>{SPLIT_NAME[days]} · {days} day{days > 1 ? 's' : ''} a week</span>
        <span class="small muted">{minutes} min workouts{walk ? ` · ${walks} walks of ${walk.walkMinutes} min` : ''}. Starting weights are estimates from your bodyweight. Adjust them on your first set and the app remembers.</span>
      </div>
      {workoutDays.map((d) => (
        <div class="card col" style={{ gap: 0 }}>
          <div class="row" style={{ marginBottom: 4 }}><span class="display" style={{ fontSize: 19 }}>{d.name}</span><span class="small muted">{when(d.id)}</span></div>
          <div class="list">{d.exercises.map((e) => <div class="list-row" style={{ minHeight: 34, fontSize: 13 }}><span>{e.name}</span><span class="soft">{fmtTarget(e)}</span></div>)}</div>
        </div>
      ))}
      <button type="button" class="btn" onClick={use}>Use this plan</button>
      <div class="grid2">
        <button type="button" class="btn secondary small" style={{ width: '100%' }} onClick={() => setSeed(seed + 1)}>Shuffle exercises</button>
        <button type="button" class="btn secondary small" style={{ width: '100%' }} onClick={() => setStep('ask')}>Change answers</button>
      </div>
      <span class="tiny muted" style={{ textAlign: 'center' }}>You can still edit any day, exercise, set or weight in My Plan.</span>
    </>
  );
}
