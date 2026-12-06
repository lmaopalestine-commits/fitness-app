import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { useStore } from '../store';
import { setKV } from '../db';
import { today } from '../dates';
import { isPR } from '../engine';
import { uid } from '../templates';
import { Icon, Stepper, fmtTarget } from '../ui';
import type { PlanDay, Session, SetLog } from '../types';

export interface ActiveWorkout {
  id: string; day: PlanDay; startedAt: string; sets: SetLog[];
  exIdx: number; setIdx: number; restUntil: number | null;
}
export function newWorkout(day: PlanDay): ActiveWorkout {
  return { id: uid(), day, startedAt: new Date().toISOString(), sets: [], exIdx: 0, setIdx: 0, restUntil: null };
}
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.max(0, s) % 60).padStart(2, '0')}`;

export function Workout({ initial, onClose }: { initial: ActiveWorkout; onClose: () => void }) {
  const { data, actions } = useStore();
  const [w, setW] = useState(initial);
  const [tick, setTick] = useState(Date.now());
  const [summary, setSummary] = useState<{ session: Session; notes: string[]; prs: string[] } | null>(null);
  const ex = w.day.exercises[w.exIdx];
  const lastFor = (exId: string) => [...w.sets].reverse().find((s) => s.exerciseId === exId);
  const [reps, setReps] = useState<number>(0);
  const [kg, setKg] = useState<number>(0);
  const [secs, setSecs] = useState<number>(0);

  // defaults for the current set: what you did on the previous set, else the plan
  useEffect(() => {
    if (!ex) return;
    const prev = lastFor(ex.id);
    setReps(prev?.reps ?? ex.reps ?? 0);
    setKg(prev?.weightKg ?? ex.weightKg ?? 0);
    setSecs(prev?.seconds ?? ex.seconds ?? 0);
  }, [w.exIdx, w.setIdx]);
  useEffect(() => { setKV('activeWorkout', w); }, [w]);
  useEffect(() => { const t = setInterval(() => setTick(Date.now()), 1000); return () => clearInterval(t); }, []);

  const planned = w.day.exercises.reduce((a, e) => a + e.sets, 0);
  const elapsed = Math.floor((tick - new Date(w.startedAt).getTime()) / 1000);
  const rest = w.restUntil ? Math.ceil((w.restUntil - tick) / 1000) : 0;
  const prevSessions = data.sessions;

  const advance = (next: ActiveWorkout) => {
    let { exIdx, setIdx } = next;
    setIdx++;
    if (setIdx >= w.day.exercises[exIdx].sets) { exIdx++; setIdx = 0; }
    if (exIdx >= w.day.exercises.length) { finish(next.sets, true); return; }
    setW({ ...next, exIdx, setIdx });
  };
  const confirmSet = () => {
    if (finishing.current) return;
    const log: SetLog = { exerciseId: ex.id, name: ex.name, setIndex: w.setIdx, reps: ex.seconds != null ? null : reps, seconds: ex.seconds != null ? secs : null, weightKg: ex.weightKg != null ? kg : null };
    advance({ ...w, sets: [...w.sets, log], restUntil: Date.now() + ex.restSec * 1000 });
  };
  const skipSet = () => advance({ ...w, restUntil: null });
  const finishing = useRef(false);
  const finish = async (sets: SetLog[], reachedEnd: boolean) => {
    if (finishing.current) return;
    finishing.current = true;
    const completed = reachedEnd ? sets.length > 0 : sets.length >= Math.ceil(planned / 2);
    const session: Session = {
      id: w.id, date: today(), dayId: w.day.id, dayName: w.day.name, kind: w.day.kind, startedAt: w.startedAt,
      finishedAt: new Date().toISOString(), completed, sets, walkMinutes: null, plannedSets: planned,
    };
    const prs = [...new Set(sets.filter((s) => s.weightKg != null || s.reps != null).filter((s) => isPR(prevSessions, s)).map((s) => s.name))];
    await setKV('activeWorkout', null);
    if (sets.length === 0) { onClose(); return; }
    const notes = await actions.finishSession(session);
    setSummary({ session, notes, prs });
  };
  const endEarly = () => {
    const msg = w.sets.length === 0 ? 'End this workout? Nothing has been logged yet.' : `End early? You did ${w.sets.length} of ${planned} sets. It counts as a workout if you did at least half.`;
    if (confirm(msg)) finish(w.sets, false);
  };

  const volume = useMemo(() => w.sets.reduce((a, s) => a + (s.reps ?? 0) * (s.weightKg ?? 0), 0), [w.sets]);

  if (summary) return (
    <div class="full"><div class="screen" style={{ justifyContent: 'center' }}>
      <h1 style={{ fontSize: 44 }}>{summary.session.completed ? 'Workout done' : 'Workout saved'}</h1>
      <span class="soft">{summary.session.dayName} · {summary.session.sets.length} of {planned} sets · {mmss(elapsed)}{volume ? ` · ${Math.round(volume)} kg lifted` : ''}</span>
      {!summary.session.completed && <div class="card small soft">Less than half the sets were done, so this one doesn't count toward your Strength level.</div>}
      {summary.prs.length > 0 && <div class="card col"><span class="pill" style={{ background: 'var(--gold)', alignSelf: 'flex-start' }}>NEW RECORD</span>{summary.prs.map((p) => <span>{p}</span>)}</div>}
      {summary.notes.length > 0 && <div class="card col"><span class="small muted" style={{ letterSpacing: 1 }}>NEXT TIME (AUTO-PROGRESS)</span>{summary.notes.map((n) => <span>{n}</span>)}</div>}
      <button type="button" class="btn" onClick={onClose}>Done</button>
    </div></div>
  );

  if (!ex) return null;
  const nextEx = w.setIdx + 1 >= ex.sets ? w.day.exercises[w.exIdx + 1] : ex;
  const doneCount = w.sets.length;

  return (
    <div class="full"><div class="screen">
      <div class="row">
        <button type="button" class="chip" onClick={endEarly}>End workout</button>
        <div class="col" style={{ alignItems: 'flex-end', gap: 0 }}>
          <span class="display" style={{ fontSize: 18 }}>{w.day.name} · {mmss(elapsed)}</span>
          <span class="small muted">Exercise {w.exIdx + 1} of {w.day.exercises.length} · {doneCount} of {planned} sets</span>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${Math.min(planned, 30)}, minmax(0,1fr))`, gap: 3 }}>
        {Array.from({ length: Math.min(planned, 30) }, (_, i) => <div style={{ height: 6, borderRadius: 99, background: i < doneCount ? 'var(--strength)' : i === doneCount ? 'var(--accent)' : 'var(--card2)' }} />)}
      </div>
      <div class="col" style={{ gap: 2, marginTop: 4 }}>
        <h1 style={{ fontSize: 44, lineHeight: 1 }}>{ex.name}</h1>
        <span style={{ color: 'var(--strength-l)', fontWeight: 600 }}>Set {w.setIdx + 1} of {ex.sets} · plan: {fmtTarget({ ...ex, sets: 1 }).replace(/^1 × /, '')}</span>
      </div>
      {rest > 0 && (
        <div class="card row" style={{ boxShadow: 'inset 0 0 0 2px var(--focus)' }}>
          <div class="col" style={{ gap: 0 }}><span class="small muted">Rest</span><span class="display" style={{ fontSize: 34, color: 'var(--focus-l)' }}>{mmss(rest)}</span></div>
          <div class="row" style={{ gap: 6 }}>
            <button type="button" class="chip" onClick={() => setW({ ...w, restUntil: (w.restUntil ?? Date.now()) + 30000 })}>+30 s</button>
            <button type="button" class="chip" onClick={() => setW({ ...w, restUntil: null })}>Skip rest</button>
          </div>
        </div>
      )}
      <div class="card" style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 14, padding: '16px 8px' }}>
        {ex.seconds != null ? <Stepper label="Seconds" value={secs} onChange={setSecs} step={5} unit="seconds" />
          : <Stepper label="Reps" value={reps} onChange={setReps} unit="reps" />}
        {ex.weightKg != null && <Stepper label="Weight" value={kg} onChange={setKg} step={ex.incrementKg || 2.5} unit="kg" fmt={(v) => String(+v.toFixed(2))} />}
      </div>
      <button type="button" class="btn" style={{ height: 64, fontSize: 24 }} onClick={confirmSet}><Icon name="check" size={26} color="#fff" width={3} />Confirm set</button>
      <span class="small muted" style={{ textAlign: 'center', marginTop: -6 }}>Did something different? Change reps or weight first.</span>
      <div class="card list" style={{ padding: '4px 14px' }}>
        {Array.from({ length: ex.sets }, (_, i) => {
          const s = w.sets.find((x) => x.exerciseId === ex.id && x.setIndex === i);
          const txt = s ? (s.seconds != null ? `${s.seconds} s` : `${s.reps}`) + (s.weightKg != null ? ` × ${s.weightKg} kg` : ' reps') : fmtTarget({ ...ex, sets: 1 }).replace(/^1 × /, '');
          return <div class="list-row" style={{ color: i === w.setIdx ? '#fff' : s ? 'var(--soft)' : 'var(--muted)' }}><span>Set {i + 1}</span><span>{txt}</span><span style={{ fontWeight: 600 }}>{s ? '✓ done' : i === w.setIdx ? 'now' : 'next'}</span></div>;
        })}
      </div>
      {nextEx && nextEx !== ex && <div class="card col" style={{ gap: 2 }}><span class="small muted">Up next</span><span style={{ fontWeight: 600 }}>{nextEx.name} · {fmtTarget(nextEx)}</span></div>}
      <button type="button" class="btn ghost" onClick={skipSet}>Skip this set</button>
    </div></div>
  );
}
