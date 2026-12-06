import { useState } from 'preact/hooks';
import { useStore } from '../store';
import { today } from '../dates';
import { proteinTarget } from '../engine';
import { Icon, fmtHours } from '../ui';

export function Sheet({ onClose, children }: { onClose: () => void; children: any }) {
  return <div class="overlay" onClick={onClose}><div class="sheet" role="dialog" onClick={(e) => e.stopPropagation()}>{children}</div></div>;
}

export function SleepSheet({ onClose }: { onClose: () => void }) {
  const { data, actions } = useStore();
  const p = data.profile!;
  const cur = data.dailies.find((d) => d.date === today())?.sleepH;
  const [h, setH] = useState(cur ?? 7.5);
  const save = async (v: number) => { await actions.setSleep(v); actions.toast(v >= p.sleepTargetH ? `Sleep saved: ${fmtHours(v)}. +25% training bonus today.` : `Sleep saved: ${fmtHours(v)}.`); onClose(); };
  return (
    <Sheet onClose={onClose}>
      <div class="col" style={{ alignItems: 'center', gap: 12 }}>
        <Icon name="moon" size={32} color="var(--focus)" />
        <h2 style={{ fontSize: 24 }}>Hours slept last night</h2>
        <div class="row" style={{ gap: 16 }}>
          <button type="button" class="step" aria-label="15 minutes less" onClick={() => setH(Math.max(0, h - 0.25))}>−</button>
          <span class="big" style={{ color: 'var(--focus-l)', minWidth: 150, textAlign: 'center' }}>{fmtHours(h)}</span>
          <button type="button" class="step" aria-label="15 minutes more" onClick={() => setH(Math.min(16, h + 0.25))}>+</button>
        </div>
        <div class="grid3" style={{ gridTemplateColumns: 'repeat(4, minmax(0,1fr))', width: '100%' }}>
          {[6, 7, 7.5, 8].map((v) => <button type="button" class={`chip ${h === v ? 'on' : ''}`} onClick={() => setH(v)}>{v} h</button>)}
        </div>
        <button type="button" class="btn" onClick={() => save(h)}>Save sleep</button>
        <span class="small muted" style={{ textAlign: 'center' }}>{p.sleepTargetH} h or more gives a +25% bonus to today's training.</span>
      </div>
    </Sheet>
  );
}

export function ProteinSheet({ onClose }: { onClose: () => void }) {
  const { data, actions } = useStore();
  const target = proteinTarget(data.profile!);
  const cur = data.dailies.find((d) => d.date === today())?.proteinG ?? 0;
  const [v, setV] = useState('');
  return (
    <Sheet onClose={onClose}>
      <h2>Protein today: {cur} / {target} g</h2>
      <div class="grid3" style={{ gridTemplateColumns: 'repeat(4, minmax(0,1fr))' }}>
        {[10, 20, 30, 40].map((g) => <button type="button" class="btn secondary small" style={{ width: '100%' }} onClick={() => { actions.addProtein(g); onClose(); }}>+{g} g</button>)}
      </div>
      <div class="row" style={{ gap: 8 }}>
        <input aria-label="Grams" inputMode="numeric" placeholder="Other amount (g)" value={v} onInput={(e) => setV(e.currentTarget.value)} />
        <button type="button" class="btn small" disabled={!parseInt(v)} onClick={() => { actions.addProtein(parseInt(v)); onClose(); }}>Add</button>
      </div>
      <div class="grid2">
        <button type="button" class="btn secondary small" style={{ width: '100%' }} onClick={() => { actions.setProtein(target); onClose(); }}>I hit my target</button>
        <button type="button" class="btn secondary small" style={{ width: '100%' }} disabled={cur === 0} onClick={() => { actions.setProtein(0); onClose(); }}>Reset today</button>
      </div>
    </Sheet>
  );
}

export function WalkSheet({ planned, dayId, onClose }: { planned: number; dayId: string | null; onClose: () => void }) {
  const { actions } = useStore();
  const [m, setM] = useState(planned);
  return (
    <Sheet onClose={onClose}>
      <h2>Log a walk or jog</h2>
      <div class="row" style={{ gap: 16, justifyContent: 'center' }}>
        <button type="button" class="step" aria-label="5 minutes less" onClick={() => setM(Math.max(5, m - 5))}>−</button>
        <span class="big" style={{ color: 'var(--cardio-l)', minWidth: 120, textAlign: 'center' }}>{m} min</span>
        <button type="button" class="step" aria-label="5 minutes more" onClick={() => setM(m + 5)}>+</button>
      </div>
      <button type="button" class="btn" onClick={async () => { await actions.logWalk(m, dayId); actions.toast(`Walk logged: ${m} min`); onClose(); }}>Save</button>
    </Sheet>
  );
}

/** Opened from a notification tap: one question, one tap. */
export function CheckIn({ kind, onClose, onQuickDone }: { kind: string; onClose: () => void; onQuickDone: () => Promise<boolean> }) {
  const { data, actions } = useStore();
  const [sub, setSub] = useState<'protein' | 'walk' | null>(null);
  if (kind === 'sleep') return <SleepSheet onClose={onClose} />;
  if (sub === 'protein') return <ProteinSheet onClose={onClose} />;
  const target = proteinTarget(data.profile!);
  const yesNo = (q: string, yes: () => void, no: () => void, sub2?: string) => (
    <Sheet onClose={onClose}>
      <div class="col" style={{ alignItems: 'center', gap: 14, textAlign: 'center' }}>
        <h2 style={{ fontSize: 26 }}>{q}</h2>
        {sub2 && <span class="small soft">{sub2}</span>}
        <div class="grid2" style={{ width: '100%' }}>
          <button type="button" class="btn" style={{ height: 56 }} onClick={yes}>Yes</button>
          <button type="button" class="btn secondary" style={{ height: 56 }} onClick={no}>No</button>
        </div>
      </div>
    </Sheet>
  );
  if (kind === 'protein') return yesNo(`Did you hit ${target} g protein?`, async () => { await actions.setProtein(target); actions.toast('Protein target logged.'); onClose(); }, () => setSub('protein'), 'No opens the protein log so you can add what you had.');
  if (kind === 'walk') {
    const planned = data.plan?.days.find((d) => d.kind === 'walk');
    if (sub === 'walk') return <WalkSheet planned={planned?.walkMinutes ?? 30} dayId={planned?.id ?? null} onClose={onClose} />;
    return yesNo('Did you do your planned walk?', () => setSub('walk'), onClose);
  }
  if (kind === 'workout') return yesNo("Did you do today's workout?", async () => { const ok = await onQuickDone(); actions.toast(ok ? 'Logged as done, as planned.' : 'No workout planned today.'); onClose(); }, onClose, 'Yes logs every planned set as done. You can edit the plan if something changed.');
  onClose();
  return null;
}
