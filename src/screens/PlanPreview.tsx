import { WEEKDAYS } from '../dates';
import { fmtTarget } from '../ui';
import type { Plan } from '../types';

/** Read-only view of a plan: each workout day with its weekdays and exercises. */
export function PlanPreview({ plan }: { plan: Plan }) {
  const when = (id: string) => plan.schedule.map((ids, i) => (ids.includes(id) ? WEEKDAYS[i] : null)).filter(Boolean).join(', ') || 'not scheduled';
  return (
    <>
      {plan.days.map((d) => d.kind === 'walk' ? (
        <div class="card row" style={{ minHeight: 48 }}><span class="display" style={{ fontSize: 18 }}>{d.name} · {d.walkMinutes} min</span><span class="small muted">{when(d.id)}</span></div>
      ) : (
        <div class="card col" style={{ gap: 0 }}>
          <div class="row" style={{ marginBottom: 4 }}><span class="display" style={{ fontSize: 19 }}>{d.name}</span><span class="small muted">{when(d.id)}</span></div>
          <div class="list">{d.exercises.map((e) => <div class="list-row" style={{ minHeight: 34, fontSize: 13 }}><span>{e.name}</span><span class="soft">{fmtTarget(e)}</span></div>)}</div>
        </div>
      ))}
    </>
  );
}
