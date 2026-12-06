import { useState } from 'preact/hooks';
import { useStore } from '../store';
import { TEMPLATES, emptyPlan, suggestPlan } from '../templates';
import { Icon } from '../ui';

export function PlanSetup({ onDone }: { onDone: () => void }) {
  const { actions } = useStore();
  const [mode, setMode] = useState<'pick' | 'scratch' | 'template'>('pick');
  const [days, setDays] = useState(3);
  const [equip, setEquip] = useState<'gym' | 'outdoor'>('gym');
  const [walks, setWalks] = useState(2);

  const choose = async (p: ReturnType<typeof emptyPlan>) => { await actions.savePlan(p); onDone(); };

  const Opt = ({ icon, title, desc, onClick }: { icon: any; title: string; desc: string; onClick: () => void }) => (
    <button type="button" class="card row" style={{ border: 'none', textAlign: 'left', alignItems: 'flex-start', gap: 14, padding: 18, justifyContent: 'flex-start' }} onClick={onClick}>
      <div style={{ width: 48, height: 48, borderRadius: 14, background: 'repeating-linear-gradient(135deg, #3A2350 0 6px, #46295F 6px 12px)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <Icon name={icon} size={24} color="#C9A8FF" />
      </div>
      <div class="col" style={{ gap: 4 }}><span class="display" style={{ fontSize: 22 }}>{title}</span><span class="small soft" style={{ lineHeight: 1.4 }}>{desc}</span></div>
    </button>
  );
  const Counter = ({ label, value, set, min, max }: { label: string; value: number; set: (n: number) => void; min: number; max: number }) => (
    <div class="card row">
      <span>{label}</span>
      <div class="row" style={{ gap: 10 }}>
        <button type="button" class="step" aria-label={`Fewer ${label}`} onClick={() => set(Math.max(min, value - 1))}>−</button>
        <span class="display" style={{ fontSize: 28, minWidth: 24, textAlign: 'center' }}>{value}</span>
        <button type="button" class="step" aria-label={`More ${label}`} onClick={() => set(Math.min(max, value + 1))}>+</button>
      </div>
    </div>
  );

  return (
    <div class="screen">
      <div class="grid2" style={{ gap: 6 }}><div class="bar"><div style={{ width: '100%' }} /></div><div class="bar"><div style={{ width: '100%' }} /></div></div>
      <div class="col" style={{ gap: 4 }}>
        <span class="small muted" style={{ letterSpacing: 1 }}>STEP 2 OF 2</span>
        <h1>Your workout plan</h1>
        <span class="small soft">Your plan drives every workout. You can change it any time.</span>
      </div>
      {mode === 'pick' && <>
        <Opt icon="plan" title="Enter my plan" desc="Already have a program? Add your days, exercises, sets, reps and weights." onClick={() => choose(emptyPlan())} />
        <Opt icon="trend" title="Build from scratch" desc="Pick how many days a week and what you have access to. The app suggests exercises, sets and reps, and you edit them." onClick={() => setMode('scratch')} />
        <Opt icon="flag" title="Start from a template" desc="3-day full body, upper/lower, or outdoor bodyweight only. Then make it yours." onClick={() => setMode('template')} />
      </>}
      {mode === 'scratch' && <>
        <Counter label="Workouts a week" value={days} set={setDays} min={1} max={5} />
        <div class="card col">
          <span>Where do you train?</span>
          <div class="grid2">
            <button type="button" class={`chip ${equip === 'gym' ? 'on' : ''}`} aria-pressed={equip === 'gym'} onClick={() => setEquip('gym')}>Gym</button>
            <button type="button" class={`chip ${equip === 'outdoor' ? 'on' : ''}`} aria-pressed={equip === 'outdoor'} onClick={() => setEquip('outdoor')}>Outdoors / park</button>
          </div>
        </div>
        <Counter label="Walks a week" value={walks} set={setWalks} min={0} max={5} />
        <div style={{ flex: 1 }} />
        <button type="button" class="btn" onClick={() => choose(suggestPlan(days, equip, walks))}>Suggest my plan</button>
        <button type="button" class="btn ghost" onClick={() => setMode('pick')}>Back</button>
      </>}
      {mode === 'template' && <>
        {TEMPLATES.map((t) => <Opt icon="flag" title={t.name} desc={t.desc} onClick={() => choose(t.build())} />)}
        <button type="button" class="btn ghost" onClick={() => setMode('pick')}>Back</button>
      </>}
    </div>
  );
}
