import { useState } from 'preact/hooks';
import { useStore } from '../store';
import { emptyPlan } from '../templates';
import { LibraryBrowser } from './Library';
import { ImportScreen } from './Import';
import { Generator } from './Generator';
import { Icon } from '../ui';

export function PlanSetup({ onDone }: { onDone: () => void }) {
  const { actions } = useStore();
  const [mode, setMode] = useState<'pick' | 'scratch' | 'template' | 'import'>('pick');

  const choose = async (p: ReturnType<typeof emptyPlan>) => { await actions.savePlan(p); onDone(); };

  const Opt = ({ icon, title, desc, onClick }: { icon: any; title: string; desc: string; onClick: () => void }) => (
    <button type="button" class="card row" style={{ border: 'none', textAlign: 'left', alignItems: 'flex-start', gap: 14, padding: 18, justifyContent: 'flex-start' }} onClick={onClick}>
      <div style={{ width: 48, height: 48, borderRadius: 14, background: 'repeating-linear-gradient(135deg, #3A2350 0 6px, #46295F 6px 12px)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <Icon name={icon} size={24} color="#C9A8FF" />
      </div>
      <div class="col" style={{ gap: 4 }}><span class="display" style={{ fontSize: 22 }}>{title}</span><span class="small soft" style={{ lineHeight: 1.4 }}>{desc}</span></div>
    </button>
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
        <Opt icon="plan" title="Type it in myself" desc="Add your days, exercises, sets, reps and weights by hand." onClick={() => choose(emptyPlan())} />
        <Opt icon="trend" title="Build it for me" desc="Answer 5 quick questions. The app builds your weekly program with exercises, sets, reps and starting weights. You can edit everything." onClick={() => setMode('scratch')} />
        <Opt icon="flag" title="Pick a ready-made plan" desc="Full body, 5×5, upper/lower, push/pull/legs, home, park, ski prep and more. Then make it yours." onClick={() => setMode('template')} />
        <Opt icon="plan" title="Import a plan" desc="Paste it from your notes, or bring your workouts from Strong or Hevy." onClick={() => setMode('import')} />
      </>}
      {mode === 'scratch' && <Generator replacing={false} onUse={(p) => choose(p)} onCancel={() => setMode('pick')} />}
      {mode === 'template' && <LibraryBrowser replacing={false} onUse={(p) => choose(p)} onCancel={() => setMode('pick')} />}
      {mode === 'import' && <ImportScreen replacing={false} onDone={(p) => (p ? choose(p) : choose(emptyPlan()))} onCancel={() => setMode('pick')} />}
    </div>
  );
}
