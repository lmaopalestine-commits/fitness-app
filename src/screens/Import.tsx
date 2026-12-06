import { useMemo, useState } from 'preact/hooks';
import { useStore } from '../store';
import { parsePlanText, parseWorkoutExport, planFromWorkouts, workoutsToSessions, type TextImport } from '../importer';
import { parseDate } from '../dates';
import { PlanPreview } from './PlanPreview';
import type { Plan } from '../types';

const EXAMPLE = `Monday - Push:
Bench press 4x6 @ 80kg
Overhead press 3x8 @ 45kg
Lateral raise 3x15

Wednesday - Pull:
Pull-ups 4x6
Barbell row 3x8 @ 70kg

Friday - Legs:
Squat 5x5 100kg
Plank 3x60s

Saturday: walk 45 min`;

const fmtDate = (d: string) => parseDate(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

function Toggle({ on, set, label, sub }: { on: boolean; set: (v: boolean) => void; label: string; sub: string }) {
  return (
    <button type="button" class="row" style={{ background: 'none', border: 'none', padding: '6px 0', textAlign: 'left', gap: 12 }} aria-pressed={on} onClick={() => set(!on)}>
      <span class="col" style={{ gap: 2 }}><span style={{ fontWeight: 600 }}>{label}</span><span class="tiny muted">{sub}</span></span>
      <span class="toggle" aria-pressed={on} style={{ flexShrink: 0 }} />
    </button>
  );
}

/** Import a plan from pasted text, or workouts from a Strong / Hevy export. */
export function ImportScreen({ onDone, onCancel, replacing }: { onDone: (plan: Plan | null) => void; onCancel: () => void; replacing: boolean }) {
  const { data, actions } = useStore();
  const profile = data.profile!;
  const [tab, setTab] = useState<'text' | 'file'>('text');

  // pasted text
  const [text, setText] = useState('');
  const [read, setRead] = useState<TextImport | null>(null);

  // export file
  const [file, setFile] = useState<{ name: string; text: string } | null>(null);
  const [lbs, setLbs] = useState(false);
  const [toHistory, setToHistory] = useState(true);
  const [toPlan, setToPlan] = useState(true);
  const [busy, setBusy] = useState(false);
  const parsed = useMemo(() => {
    if (!file) return null;
    try { return { ok: parseWorkoutExport(file.text, lbs) } as const; } catch (e) { return { err: (e as Error).message } as const; }
  }, [file, lbs]);
  const exp = parsed && 'ok' in parsed ? parsed.ok : null;
  const sessions = useMemo(() => (exp ? workoutsToSessions(exp.workouts, exp.source) : []), [exp]);
  const filePlan = useMemo(() => (exp ? planFromWorkouts(exp.workouts, profile) : null), [exp, profile]);

  const confirmReplace = () => !replacing || confirm('Replace your current plan with this one? Your workout history stays.');

  const pickFile = async (f: File | undefined) => {
    if (!f) return;
    if (f.size > 20 * 1024 * 1024) { actions.toast('That file is too big (over 20 MB).'); return; }
    setFile({ name: f.name, text: await f.text() });
  };

  const importFile = async () => {
    if (!exp) return;
    const plan = toPlan && filePlan && filePlan.days.length ? filePlan : null;
    if (plan && !confirmReplace()) return;
    setBusy(true);
    try {
      if (toHistory && sessions.length) await actions.importSessions(sessions);
      actions.toast([toHistory && sessions.length ? `${sessions.length} workouts added to History` : '', plan ? 'new plan saved' : ''].filter(Boolean).join(', ') + '.');
      onDone(plan);
    } finally { setBusy(false); }
  };

  return (
    <>
      <div class="grid2" role="tablist">
        <button type="button" role="tab" class={`chip ${tab === 'text' ? 'on' : ''}`} aria-selected={tab === 'text'} onClick={() => setTab('text')}>Paste text</button>
        <button type="button" role="tab" class={`chip ${tab === 'file' ? 'on' : ''}`} aria-selected={tab === 'file'} onClick={() => setTab('file')}>Strong or Hevy file</button>
      </div>

      {tab === 'text' && !read && <>
        <span class="small soft" style={{ lineHeight: 1.4 }}>Paste your program from Notes, a message, or a coach's PDF. Write each day on its own line (weekdays are optional), then one exercise per line like <b>Bench press 3x8 @ 80kg</b>.</span>
        <label for="imp-text" class="sr-only">Your plan</label>
        <textarea id="imp-text" value={text} onInput={(e) => setText(e.currentTarget.value)} placeholder={EXAMPLE} rows={14}
          style={{ width: '100%', boxSizing: 'border-box', background: 'var(--card)', color: 'var(--text, #fff)', border: '1px solid #4A3560', borderRadius: 12, padding: 12, fontSize: 15, fontFamily: 'inherit', lineHeight: 1.4, resize: 'vertical' }} />
        <button type="button" class="btn" disabled={!text.trim()} onClick={() => setRead(parsePlanText(text, profile))}>Read my plan</button>
        <button type="button" class="btn ghost small" onClick={() => setText(EXAMPLE)}>Fill in an example</button>
      </>}

      {tab === 'text' && read && <>
        {read.days === 0 && read.plan.days.length === 0 ? (
          <div class="card small soft">I couldn't find any exercises. Try one exercise per line, like "Squat 3x5 100kg".</div>
        ) : (
          <span class="small muted">Found {read.days} workout day{read.days === 1 ? '' : 's'} and {read.exercises} exercises. Weights you left out are estimates; fix them on your first set and the app remembers.</span>
        )}
        {read.skipped.length > 0 && <div class="card col" style={{ gap: 4 }}>
          <span class="small" style={{ fontWeight: 600 }}>Lines I skipped</span>
          {read.skipped.slice(0, 8).map((l) => <span class="tiny muted">{l}</span>)}
          {read.skipped.length > 8 && <span class="tiny muted">and {read.skipped.length - 8} more</span>}
        </div>}
        <PlanPreview plan={read.plan} />
        {read.plan.days.length > 0 && <button type="button" class="btn" onClick={() => { if (confirmReplace()) { actions.toast('Plan imported.'); onDone(read.plan); } }}>Use this plan</button>}
        <button type="button" class="btn secondary small" onClick={() => setRead(null)}>Edit the text</button>
      </>}

      {tab === 'file' && <>
        <div class="card col" style={{ gap: 6 }}>
          <span class="small soft" style={{ lineHeight: 1.4 }}><b>Strong:</b> Settings → Export Strong data. <b>Hevy:</b> Profile → Settings → Export & import data → Export workouts. Save the .csv to Files, then pick it here.</span>
          <span class="tiny muted">The file is read on your phone and never uploaded.</span>
        </div>
        <label class="btn secondary" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {file ? `Change file (${file.name})` : 'Choose export file (.csv)'}
          <input type="file" accept=".csv,text/csv,text/comma-separated-values,text/plain" style={{ display: 'none' }} onChange={(e) => pickFile(e.currentTarget.files?.[0])} />
        </label>
        {parsed && 'err' in parsed && <div class="card small" style={{ color: '#FF8DBE' }}>{parsed.err}</div>}
        {exp && exp.workouts.length === 0 && <div class="card small soft">No workouts found in this file.</div>}
        {exp && exp.workouts.length > 0 && <>
          <div class="card col" style={{ gap: 4 }}>
            <span class="display" style={{ fontSize: 20 }}>{exp.source}: {exp.workouts.length} workouts</span>
            <span class="small muted">{fmtDate(exp.workouts[0].date)} to {fmtDate(exp.workouts[exp.workouts.length - 1].date)}</span>
            {exp.unitGuessed && <div class="col" style={{ gap: 6, marginTop: 6 }}>
              <span class="small">Your weights are in:</span>
              <div class="grid2">
                <button type="button" class={`chip ${!lbs ? 'on' : ''}`} aria-pressed={!lbs} onClick={() => setLbs(false)}>kg</button>
                <button type="button" class={`chip ${lbs ? 'on' : ''}`} aria-pressed={lbs} onClick={() => setLbs(true)}>lb</button>
              </div>
            </div>}
          </div>
          <div class="card col" style={{ gap: 4 }}>
            <Toggle on={toHistory} set={setToHistory} label="Add them to my history" sub="Counts toward levels, records and charts. Importing again won't duplicate." />
            <Toggle on={toPlan} set={setToPlan} label="Make my plan from them" sub="Each routine from your last 6 weeks becomes a plan day, with your latest weights." />
          </div>
          {toPlan && filePlan && (filePlan.days.length ? <PlanPreview plan={filePlan} /> : <span class="small muted">No lifting in the last 6 weeks of this file to build a plan from.</span>)}
          <button type="button" class="btn" disabled={busy || (!toHistory && !(toPlan && filePlan?.days.length))} onClick={importFile}>{busy ? 'Importing…' : 'Import'}</button>
        </>}
      </>}

      <button type="button" class="btn ghost" onClick={onCancel}>Cancel</button>
    </>
  );
}
