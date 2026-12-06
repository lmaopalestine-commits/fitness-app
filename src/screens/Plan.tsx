import { useState } from 'preact/hooks';
import { useStore } from '../store';
import { EXERCISES, makeDay, makeExercise } from '../templates';
import { LIBRARY, alternatives, exerciseFor, findLib, suggestionsForDay, PATTERN_LABEL, type Equipment } from '../generator';
import { Generator } from './Generator';
import { LibraryBrowser } from './Library';
import { ImportScreen } from './Import';
import { WEEKDAYS, today, weekdayIndex } from '../dates';
import { Icon, fmtTarget } from '../ui';
import type { DayKind, Plan as PlanT, PlanDay, PlanExercise } from '../types';

const KIND_LABEL: Record<DayKind, string> = { strength: 'Gym', bodyweight: 'Bodyweight', walk: 'Walk / jog' };
const KIND_COLOR: Record<DayKind, string> = { strength: 'var(--strength)', bodyweight: 'var(--focus)', walk: 'var(--cardio)' };

export function PlanScreen() {
  const { data, actions } = useStore();
  const plan = data.plan!;
  const [open, setOpen] = useState<string | null>(plan.days[0]?.id ?? null);
  const [editEx, setEditEx] = useState<{ dayId: string; ex: PlanExercise; isNew: boolean } | null>(null);
  const [editWd, setEditWd] = useState<number | null>(null);
  const [gen, setGen] = useState<'build' | 'library' | 'import' | null>(null);
  const [swap, setSwap] = useState<{ dayId: string; ex: PlanExercise } | null>(null);
  const equipment: Equipment = data.profile!.equipment ?? 'gym';
  const genOpts = { goal: data.profile!.goal, daysPerWeek: 3, minutes: 60, equipment, experience: data.profile!.experience ?? 'new', walksPerWeek: 0, weightKg: data.profile!.weightKg };
  const save = (p: PlanT) => actions.savePlan(p);
  const updDay = (id: string, fn: (d: PlanDay) => PlanDay) => save({ ...plan, days: plan.days.map((d) => (d.id === id ? fn(d) : d)) });
  const todayWd = weekdayIndex(today());
  const usePlan = (np: PlanT, msg?: string) => { save(np); setGen(null); setOpen(np.days[0]?.id ?? null); if (msg) actions.toast(msg); };

  const addDay = (kind: DayKind) => {
    const d = makeDay(kind === 'walk' ? 'Walk' : `Day ${String.fromCharCode(65 + plan.days.filter((x) => x.kind !== 'walk').length)}`, kind, [], 30);
    save({ ...plan, days: [...plan.days, d] });
    setOpen(d.id);
  };
  const removeDay = (id: string) => {
    if (!confirm('Delete this day from your plan?')) return;
    save({ ...plan, days: plan.days.filter((d) => d.id !== id), schedule: plan.schedule.map((ids) => ids.filter((x) => x !== id)) });
  };
  const moveEx = (day: PlanDay, i: number, dir: -1 | 1) => {
    const ex = [...day.exercises]; const j = i + dir;
    if (j < 0 || j >= ex.length) return;
    [ex[i], ex[j]] = [ex[j], ex[i]];
    updDay(day.id, (d) => ({ ...d, exercises: ex }));
  };

  return (
    <div class="screen with-nav">
      <div class="row"><h1>My plan</h1>
        <button type="button" class="row small soft" style={{ background: 'none', border: 'none', gap: 8 }} aria-pressed={plan.autoProgress} onClick={() => save({ ...plan, autoProgress: !plan.autoProgress })}>
          Auto-progress <span class="toggle" aria-pressed={plan.autoProgress} style={{ display: 'inline-block' }} />
        </button>
      </div>
      <button type="button" class="btn" style={{ height: 48, fontSize: 18 }} onClick={() => setGen('build')}><Icon name="trend" size={20} color="#fff" />{plan.days.length ? 'Build me a new plan' : 'Build my plan for me'}</button>
      <div class="grid2" style={{ marginTop: -6 }}>
        <button type="button" class="btn secondary small" style={{ width: '100%' }} onClick={() => setGen('library')}>Ready-made plans</button>
        <button type="button" class="btn secondary small" style={{ width: '100%' }} onClick={() => setGen('import')}>Import</button>
      </div>
      <div class="card" style={{ padding: 4, display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0,1fr))', gap: 2 }}>
        {WEEKDAYS.map((w, i) => {
          const days = plan.schedule[i].map((id) => plan.days.find((d) => d.id === id)).filter(Boolean) as PlanDay[];
          return (
            <button type="button" key={w} onClick={() => setEditWd(i)} style={{ border: 'none', borderRadius: 10, background: i === todayWd ? 'var(--card2)' : 'transparent', padding: '8px 0', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, minHeight: 60 }}>
              <span class="tiny muted">{w}</span>
              <span style={{ fontSize: 11, fontWeight: 700, maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{days.length ? days.map((d) => (d.kind === 'walk' ? 'Walk' : (d.name.match(/^Day (\w+)/)?.[1] ?? d.name.split(/[ ·]/)[0]).slice(0, 6))).join('+') : 'Rest'}</span>
              <div class="row" style={{ gap: 2 }}>{days.length ? days.map((d) => <div style={{ width: 6, height: 6, borderRadius: 3, background: KIND_COLOR[d.kind] }} />) : <div style={{ width: 6, height: 6, borderRadius: 3, background: '#4A3560' }} />}</div>
            </button>
          );
        })}
      </div>
      <span class="tiny muted" style={{ marginTop: -8 }}>Tap a weekday to choose what's planned on it.</span>

      {plan.days.length === 0 && <div class="card soft small">Your plan is empty. Add your first workout day below, then add exercises to it.</div>}

      {plan.days.map((day) => {
        const isOpen = open === day.id;
        const when = plan.schedule.map((ids, i) => (ids.includes(day.id) ? WEEKDAYS[i] : null)).filter(Boolean).join(', ') || 'not scheduled';
        return (
          <div class="card col" style={{ gap: 0, boxShadow: isOpen ? 'inset 0 0 0 2px var(--accent)' : undefined }}>
            <button type="button" class="row" style={{ background: 'none', border: 'none', padding: 0, minHeight: 32, textAlign: 'left' }} onClick={() => setOpen(isOpen ? null : day.id)} aria-expanded={isOpen}>
              <span class="display" style={{ fontSize: 20 }}>{day.name}</span>
              <span class="small muted">{day.kind === 'walk' ? `${day.walkMinutes} min` : `${day.exercises.length} exercises`} · {when}</span>
            </button>
            {isOpen && <div class="col" style={{ gap: 10, marginTop: 10 }}>
              <div class="grid2">
                <div><label for={`n-${day.id}`}>Name</label><input id={`n-${day.id}`} value={day.name} onChange={(e) => updDay(day.id, (d) => ({ ...d, name: e.currentTarget.value || d.name }))} /></div>
                <div><label for={`k-${day.id}`}>Type</label>
                  <select id={`k-${day.id}`} value={day.kind} onChange={(e) => updDay(day.id, (d) => ({ ...d, kind: e.currentTarget.value as DayKind, walkMinutes: e.currentTarget.value === 'walk' ? d.walkMinutes ?? 30 : null }))}>
                    {Object.entries(KIND_LABEL).map(([k, v]) => <option value={k}>{v}</option>)}
                  </select></div>
              </div>
              {day.kind === 'walk' ? (
                <div><label for={`m-${day.id}`}>Minutes</label><input id={`m-${day.id}`} inputMode="numeric" value={day.walkMinutes ?? 30} onChange={(e) => updDay(day.id, (d) => ({ ...d, walkMinutes: parseInt(e.currentTarget.value) || 30 }))} /></div>
              ) : (
                <div class="list">
                  {day.exercises.map((ex, i) => (
                    <div class="list-row">
                      <div class="col" style={{ gap: 0 }}>
                        <button type="button" aria-label="Move up" style={{ background: 'none', border: 'none', padding: 0, height: 20, color: 'var(--muted)' }} onClick={() => moveEx(day, i, -1)}><Icon name="up" size={18} /></button>
                        <button type="button" aria-label="Move down" style={{ background: 'none', border: 'none', padding: 0, height: 20, color: 'var(--muted)' }} onClick={() => moveEx(day, i, 1)}><Icon name="down" size={18} /></button>
                      </div>
                      <span style={{ flex: 1, fontWeight: 600 }}>{ex.name}</span>
                      <button type="button" style={{ height: 36, border: '1px solid #4A3560', borderRadius: 10, background: 'var(--nav)', fontSize: 13, padding: '0 10px' }} onClick={() => setEditEx({ dayId: day.id, ex, isNew: false })}>{fmtTarget(ex)}</button>
                      {findLib(ex.name) && <button type="button" aria-label={`Swap ${ex.name}`} style={{ height: 36, width: 40, border: 'none', borderRadius: 10, background: 'var(--card2)', color: 'var(--soft)', fontSize: 12, fontWeight: 600 }} onClick={() => setSwap({ dayId: day.id, ex })}>Swap</button>}
                    </div>
                  ))}
                  <button type="button" style={{ height: 44, marginTop: 8, border: '1px dashed #6B4F8A', borderRadius: 10, background: 'transparent', color: 'var(--soft)', fontWeight: 600 }} onClick={() => setEditEx({ dayId: day.id, ex: makeExercise(''), isNew: true })}>+ Add exercise</button>
                </div>
              )}
              <button type="button" class="btn ghost" style={{ color: '#FF8DBE' }} onClick={() => removeDay(day.id)}>Delete this day</button>
            </div>}
          </div>
        );
      })}
      <div class="grid2">
        <button type="button" class="btn secondary small" style={{ width: '100%' }} onClick={() => addDay('strength')}>+ Workout day</button>
        <button type="button" class="btn secondary small" style={{ width: '100%' }} onClick={() => addDay('walk')}>+ Walk day</button>
      </div>

      {editEx && <ExerciseSheet ex={editEx.ex} isNew={editEx.isNew} onClose={() => setEditEx(null)}
        genDefaults={genOpts}
        suggestions={editEx.isNew ? suggestionsForDay(plan.days.find((d) => d.id === editEx.dayId)!, equipment).map((l) => ({ label: PATTERN_LABEL[l.pattern], ex: exerciseFor(l, genOpts) })) : []}
        onSave={(ex) => { updDay(editEx.dayId, (d) => ({ ...d, exercises: editEx.isNew ? [...d.exercises, ex] : d.exercises.map((x) => (x.id === ex.id ? ex : x)) })); setEditEx(null); }}
        onDelete={() => { updDay(editEx.dayId, (d) => ({ ...d, exercises: d.exercises.filter((x) => x.id !== editEx.ex.id) })); setEditEx(null); }} />}
      {gen && (
        <div class="full"><div class="screen">
          <h1>{gen === 'build' ? 'Build my plan' : gen === 'library' ? 'Ready-made plans' : 'Import'}</h1>
          {gen === 'build' && <Generator replacing={plan.days.length > 0} onCancel={() => setGen(null)} onUse={(np) => usePlan(np, 'New plan saved.')} />}
          {gen === 'library' && <LibraryBrowser replacing={plan.days.length > 0} onCancel={() => setGen(null)} onUse={(np) => usePlan(np, 'New plan saved.')} />}
          {gen === 'import' && <ImportScreen replacing={plan.days.length > 0} onCancel={() => setGen(null)} onDone={(np) => (np ? usePlan(np) : setGen(null))} />}
        </div></div>
      )}
      {swap && (
        <div class="overlay" onClick={() => setSwap(null)}><div class="sheet" onClick={(e) => e.stopPropagation()}>
          <h2>Swap {swap.ex.name}</h2>
          <span class="small muted">Same muscles, {equipment === 'gym' ? 'any equipment' : 'your equipment'}. Sets and reps stay the same.</span>
          {alternatives(swap.ex.name, equipment).map((l) => {
            const fresh = exerciseFor(l, genOpts);
            return (
              <button type="button" class="card row" style={{ border: 'none', background: 'var(--card2)', minHeight: 52 }} onClick={() => {
                const ex: PlanExercise = { ...swap.ex, name: l.name, weightKg: fresh.weightKg, incrementKg: fresh.incrementKg, seconds: fresh.seconds != null ? (swap.ex.seconds ?? fresh.seconds) : null, reps: fresh.seconds != null ? null : (swap.ex.reps ?? fresh.reps) };
                updDay(swap.dayId, (d) => ({ ...d, exercises: d.exercises.map((x) => (x.id === swap.ex.id ? ex : x)) }));
                setSwap(null);
              }}><span style={{ fontWeight: 600 }}>{l.name}</span><span class="small muted">{fresh.weightKg != null ? `start ~${fresh.weightKg} kg` : 'bodyweight'}</span></button>
            );
          })}
          {alternatives(swap.ex.name, equipment).length === 0 && <span class="small muted">No alternatives for your equipment.</span>}
        </div></div>
      )}
      {editWd != null && <WeekdaySheet plan={plan} wd={editWd} onClose={() => setEditWd(null)} onSave={(ids) => { save({ ...plan, schedule: plan.schedule.map((x, i) => (i === editWd ? ids : x)) }); setEditWd(null); }} />}
    </div>
  );
}

function WeekdaySheet({ plan, wd, onClose, onSave }: { plan: PlanT; wd: number; onClose: () => void; onSave: (ids: string[]) => void }) {
  const [ids, setIds] = useState<string[]>(plan.schedule[wd]);
  const toggle = (id: string) => setIds(ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]);
  return (
    <div class="overlay" onClick={onClose}><div class="sheet" onClick={(e) => e.stopPropagation()}>
      <h2>{['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'][wd]}</h2>
      <div class="list">
        {plan.days.map((d) => (
          <button type="button" class="list-row" style={{ background: 'none', border: 'none', width: '100%' }} aria-pressed={ids.includes(d.id)} onClick={() => toggle(d.id)}>
            <span>{d.name}</span><span class="toggle" aria-pressed={ids.includes(d.id)} />
          </button>
        ))}
        {plan.days.length === 0 && <span class="small muted">Add a day to your plan first.</span>}
      </div>
      <span class="small muted">Nothing selected = rest day.</span>
      <button type="button" class="btn" onClick={() => onSave(ids)}>Save</button>
    </div></div>
  );
}

function ExerciseSheet({ ex, isNew, onClose, onSave, onDelete, suggestions = [], genDefaults }: { ex: PlanExercise; isNew: boolean; onClose: () => void; onSave: (e: PlanExercise) => void; onDelete: () => void; suggestions?: { label: string; ex: PlanExercise }[]; genDefaults: Parameters<typeof exerciseFor>[1] }) {
  const [name, setName] = useState(ex.name);
  const [sets, setSets] = useState(String(ex.sets));
  const [timed, setTimed] = useState(ex.seconds != null);
  const [reps, setReps] = useState(String(ex.reps ?? 10));
  const [secs, setSecs] = useState(String(ex.seconds ?? 30));
  const [weighted, setWeighted] = useState(ex.weightKg != null);
  const [kg, setKg] = useState(String(ex.weightKg ?? 20));
  const [rest, setRest] = useState(String(ex.restSec));
  const [inc, setInc] = useState(String(ex.incrementKg));
  const pickName = (n: string) => {
    setName(n);
    const lib = findLib(n);
    const d = lib ?? EXERCISES.find((e) => e.name.toLowerCase() === n.toLowerCase());
    if (d && isNew) {
      const m = lib ? exerciseFor(lib, genDefaults) : makeExercise(d.name);
      setTimed(m.seconds != null); setReps(String(m.reps ?? 10)); setSecs(String(m.seconds ?? 30));
      setWeighted(m.weightKg != null); setKg(String(m.weightKg ?? 20)); setRest(String(m.restSec)); setInc(String(m.incrementKg));
    }
  };
  const num = (s: string, f: number) => { const v = parseFloat(s.replace(',', '.')); return Number.isFinite(v) && v >= 0 ? v : f; };
  const ok = name.trim().length > 0;
  return (
    <div class="overlay" onClick={onClose}><div class="sheet" onClick={(e) => e.stopPropagation()}>
      <h2>{isNew ? 'Add exercise' : 'Edit exercise'}</h2>
      {isNew && suggestions.length > 0 && <div class="col" style={{ gap: 6 }}>
        <span class="small muted">Suggested for this day (tap to add)</span>
        {suggestions.map((s) => <button type="button" class="row" style={{ border: 'none', borderRadius: 12, background: 'var(--card2)', padding: '10px 12px', textAlign: 'left' }} onClick={() => onSave({ ...s.ex, id: ex.id })}><span style={{ fontWeight: 600 }}>{s.ex.name}</span><span class="tiny muted">{s.label} · {fmtTarget(s.ex)}</span></button>)}
        <span class="small muted" style={{ marginTop: 4 }}>Or pick your own:</span>
      </div>}
      <div><label for="exn">Exercise</label><input id="exn" list="exlist" value={name} onInput={(e) => pickName(e.currentTarget.value)} placeholder="Start typing, e.g. Squat" />
        <datalist id="exlist">{[...new Set([...LIBRARY.map((e) => e.name), ...EXERCISES.map((e) => e.name)])].sort().map((n) => <option value={n} />)}</datalist></div>
      <div class="grid2">
        <button type="button" class={`chip ${!timed ? 'on' : ''}`} onClick={() => setTimed(false)}>Reps</button>
        <button type="button" class={`chip ${timed ? 'on' : ''}`} onClick={() => setTimed(true)}>Timed (seconds)</button>
      </div>
      <div class="grid2">
        <div><label for="exs">Sets</label><input id="exs" inputMode="numeric" value={sets} onInput={(e) => setSets(e.currentTarget.value)} /></div>
        {timed ? <div><label for="exsec">Seconds</label><input id="exsec" inputMode="numeric" value={secs} onInput={(e) => setSecs(e.currentTarget.value)} /></div>
          : <div><label for="exr">Reps</label><input id="exr" inputMode="numeric" value={reps} onInput={(e) => setReps(e.currentTarget.value)} /></div>}
      </div>
      <div class="grid2">
        <button type="button" class={`chip ${weighted ? 'on' : ''}`} onClick={() => setWeighted(true)}>With weight</button>
        <button type="button" class={`chip ${!weighted ? 'on' : ''}`} onClick={() => setWeighted(false)}>Bodyweight</button>
      </div>
      {weighted && <div class="grid2">
        <div><label for="exk">Weight (kg)</label><input id="exk" inputMode="decimal" value={kg} onInput={(e) => setKg(e.currentTarget.value)} /></div>
        <div><label for="exi">Add per step (kg)</label><input id="exi" inputMode="decimal" value={inc} onInput={(e) => setInc(e.currentTarget.value)} /></div>
      </div>}
      <div><label for="exrest">Rest between sets (seconds)</label><input id="exrest" inputMode="numeric" value={rest} onInput={(e) => setRest(e.currentTarget.value)} /></div>
      <button type="button" class="btn" disabled={!ok} onClick={() => onSave({
        ...ex, name: name.trim(), sets: Math.max(1, Math.round(num(sets, 3))),
        reps: timed ? null : Math.max(1, Math.round(num(reps, 10))), seconds: timed ? Math.max(1, Math.round(num(secs, 30))) : null,
        weightKg: weighted ? num(kg, 20) : null, incrementKg: num(inc, 2.5), restSec: Math.round(num(rest, 90)),
      })}>Save</button>
      {!isNew && <button type="button" class="btn ghost" style={{ color: '#FF8DBE' }} onClick={onDelete}>Remove from this day</button>}
    </div></div>
  );
}
