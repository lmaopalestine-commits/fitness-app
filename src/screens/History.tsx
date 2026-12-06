import { useState } from 'preact/hooks';
import { useStore } from '../store';
import * as E from '../engine';
import { parseDate, today } from '../dates';

function Bars({ values, labels, color }: { values: number[]; labels: string[]; color: string }) {
  const max = Math.max(1, ...values);
  return (
    <>
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${values.length}, minmax(0,1fr))`, gap: 6, alignItems: 'end', height: 90 }}>
        {values.map((v, i) => <div title={String(Math.round(v))} style={{ height: Math.max(2, (v / max) * 90), borderRadius: '4px 4px 0 0', background: color, opacity: i === values.length - 1 ? 1 : 0.6 }} />)}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${values.length}, minmax(0,1fr))`, gap: 6 }}>
        {labels.map((l) => <span class="tiny muted" style={{ textAlign: 'center', fontSize: 10 }}>{l}</span>)}
      </div>
    </>
  );
}

export function History() {
  const { data, actions, now } = useStore();
  const t = today(now);
  const [weeks, setWeeks] = useState(8);
  const vol = E.weeklyVolume(data.sessions, t, weeks);
  const labels = vol.map((v, i) => (weeks <= 8 || i % 4 === 3 ? parseDate(v.weekStart).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : ''));
  const avg = E.averages(data.dailies, t);
  const prs = E.personalRecords(data.sessions).slice(0, 8);
  const recent = [...data.sessions].sort((a, b) => (a.startedAt < b.startedAt ? 1 : -1)).slice(0, 10);
  const thisWeek = vol[vol.length - 1];
  return (
    <div class="screen with-nav">
      <div class="row"><h1>History</h1>
        <div class="row" style={{ background: 'var(--card)', borderRadius: 99, padding: 3, gap: 0 }}>
          {[8, 26].map((w) => <button type="button" class={`chip ${weeks === w ? 'on' : ''}`} style={{ height: 32, background: weeks === w ? undefined : 'transparent' }} onClick={() => setWeeks(w)}>{w === 8 ? '8 weeks' : '6 months'}</button>)}
        </div>
      </div>
      <div class="card col" style={{ gap: 10 }}>
        <div class="row"><span class="display" style={{ fontSize: 18 }}>Lifting volume</span><span class="small" style={{ color: 'var(--strength-l)', fontWeight: 600 }}>{(thisWeek.kg / 1000).toFixed(1)} t this week</span></div>
        <Bars values={vol.map((v) => v.kg)} labels={labels} color="var(--strength)" />
      </div>
      <div class="card col" style={{ gap: 10 }}>
        <div class="row"><span class="display" style={{ fontSize: 18 }}>Walk / jog minutes</span><span class="small" style={{ color: 'var(--cardio-l)', fontWeight: 600 }}>{thisWeek.walkMin} min this week</span></div>
        <Bars values={vol.map((v) => v.walkMin)} labels={labels} color="var(--cardio)" />
      </div>
      <div class="grid2">
        <div class="card col" style={{ gap: 2 }}><span class="small muted">Avg sleep, 14 days</span><span class="display" style={{ fontSize: 28, color: 'var(--focus-l)', textTransform: 'none' }}>{avg.sleep != null ? `${avg.sleep.toFixed(1)} h` : '—'}</span></div>
        <div class="card col" style={{ gap: 2 }}><span class="small muted">Avg protein, 14 days</span><span class="display" style={{ fontSize: 28, color: '#C9A8FF', textTransform: 'none' }}>{avg.protein != null ? `${Math.round(avg.protein)} g` : '—'}</span></div>
      </div>
      <div class="card col" style={{ gap: 0 }}>
        <span class="display" style={{ fontSize: 18, marginBottom: 6 }}>Personal records</span>
        {prs.length === 0 && <span class="small muted">Your best sets show up here after your first workout.</span>}
        <div class="list">{prs.map((r) => <div class="list-row" style={{ minHeight: 36 }}><span>{r.name}</span><span class="soft small">{r.weightKg != null ? `${r.weightKg} kg × ${r.reps}` : r.seconds != null ? `${r.seconds} s` : `${r.reps} reps`} · {parseDate(r.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</span></div>)}</div>
      </div>
      <div class="card col" style={{ gap: 0 }}>
        <span class="display" style={{ fontSize: 18, marginBottom: 6 }}>Recent sessions</span>
        {recent.length === 0 && <span class="small muted">Nothing logged yet.</span>}
        <div class="list">{recent.map((s) => (
          <div class="list-row" style={{ minHeight: 40 }}>
            <div class="col" style={{ gap: 0 }}><span>{s.dayName}{s.completed ? '' : ' (not counted)'}</span><span class="tiny muted">{parseDate(s.date).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })} · {s.kind === 'walk' ? `${s.walkMinutes} min` : `${s.sets.length} sets`}</span></div>
            <button type="button" class="chip" style={{ height: 32 }} aria-label={`Delete ${s.dayName}`} onClick={() => confirm('Delete this session?') && actions.deleteSession(s.id)}>Delete</button>
          </div>
        ))}</div>
      </div>
    </div>
  );
}
