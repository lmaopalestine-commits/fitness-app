import { useMemo, useState } from 'preact/hooks';
import { useStore } from '../store';
import { LIBRARY_PLANS, buildLibraryPlan, type LibraryPlan } from '../library';
import type { Equipment } from '../generator';
import { PlanPreview } from './PlanPreview';
import type { Plan } from '../types';

const FILTERS: [Equipment | 'all' | 'ski', string][] = [['all', 'All'], ['gym', 'Gym'], ['dumbbells', 'Dumbbells'], ['park', 'Park'], ['none', 'No gear'], ['ski', 'Ski prep']];

/** Browse ready-made programs, preview one, use it. */
export function LibraryBrowser({ onUse, onCancel, replacing }: { onUse: (p: Plan) => void; onCancel: () => void; replacing: boolean }) {
  const { data } = useStore();
  const profile = data.profile!;
  const [filter, setFilter] = useState<(typeof FILTERS)[number][0]>(profile.goal === 'ski' ? 'ski' : 'all');
  const [pick, setPick] = useState<LibraryPlan | null>(null);
  const plan = useMemo(() => (pick ? buildLibraryPlan(pick, profile) : null), [pick, profile]);
  const list = LIBRARY_PLANS.filter((p) => filter === 'all' || (filter === 'ski' ? p.goal === 'ski' : p.equipment === filter));

  if (pick && plan) return (
    <>
      <div class="col" style={{ gap: 2 }}>
        <span class="display" style={{ fontSize: 22 }}>{pick.name}</span>
        <span class="small muted">{pick.desc} Starting weights are estimates from your bodyweight; fix them on your first set and the app remembers.</span>
      </div>
      <PlanPreview plan={plan} />
      <button type="button" class="btn" onClick={() => { if (replacing && !confirm('Replace your current plan with this one? Your workout history stays.')) return; onUse(plan); }}>Use this plan</button>
      <button type="button" class="btn ghost" onClick={() => setPick(null)}>Back to all plans</button>
    </>
  );

  return (
    <>
      <div class="row" style={{ gap: 6, flexWrap: 'wrap', justifyContent: 'flex-start' }}>
        {FILTERS.map(([v, l]) => <button type="button" class={`chip ${filter === v ? 'on' : ''}`} aria-pressed={filter === v} onClick={() => setFilter(v)}>{l}</button>)}
      </div>
      {list.map((lp) => (
        <button type="button" class="card col" style={{ border: 'none', textAlign: 'left', gap: 6 }} onClick={() => setPick(lp)}>
          <span class="display" style={{ fontSize: 20 }}>{lp.name}</span>
          <span class="small soft" style={{ lineHeight: 1.4 }}>{lp.desc}</span>
          <span class="tiny muted">{new Set(lp.days.map((d) => d.name)).size === lp.days.length ? lp.days.length : lp.slots.length} workouts a week · {lp.minutes} min · {lp.walks.count ? `${lp.walks.count} ${lp.goal === 'ski' ? 'cardio' : 'walks'} · ` : ''}{lp.level}</span>
        </button>
      ))}
      <button type="button" class="btn ghost" onClick={onCancel}>Cancel</button>
    </>
  );
}
