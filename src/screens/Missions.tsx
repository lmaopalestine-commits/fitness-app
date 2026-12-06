import { useStore } from '../store';
import * as E from '../engine';
import { addDays, parseDate, today, weekStart } from '../dates';
import { Bar, Icon, Stars } from '../ui';

const COLORS = { strength: 'var(--strength)', cardio: 'var(--cardio)', focus: 'var(--focus)', protein: 'var(--accent)' };

export function Missions() {
  const { data, now } = useStore();
  const p = data.profile!, plan = data.plan!;
  const t = today(now);
  const missions = E.weeklyMissions(plan, data.sessions, data.dailies, p, t);
  const heat = E.heatStars(plan, data.sessions, t);
  const stats = E.computeStats(data.sessions, data.dailies, p, t);
  const ch = E.challenges(data.sessions, data.dailies, p, stats, heat);
  const doneCh = ch.filter((c) => c.value >= c.target).length;
  const daysLeft = Math.round((parseDate(addDays(weekStart(t), 7)).getTime() - parseDate(t).getTime()) / 86400000);
  return (
    <div class="screen with-nav">
      <h1>Missions</h1>
      <div class="card row" style={{ background: 'repeating-linear-gradient(135deg, #2E1846 0 10px, #26133A 10px 20px)', boxShadow: 'inset 0 0 0 1px #4A3560' }}>
        <div class="col" style={{ gap: 4 }}>
          <span class="display" style={{ fontSize: 18 }}>Heat</span>
          <span class="small soft">{heat ? `${heat} week${heat > 1 ? 's' : ''} in a row with your full plan done.` : 'Finish your whole weekly plan to earn your first star.'}</span>
        </div>
        <Stars n={heat} size={20} />
      </div>
      <div class="row" style={{ alignItems: 'baseline' }}><h2>This week</h2><span class="small muted">Resets Monday · {daysLeft} day{daysLeft === 1 ? '' : 's'} left</span></div>
      {missions.map((m) => {
        const done = m.value >= m.target;
        return (
          <div class="card col" style={{ gap: 8, boxShadow: done ? 'inset 0 0 0 2px var(--gold)' : undefined }}>
            <div class="row"><span style={{ fontWeight: 600 }}>{m.title}</span>
              {done ? <span class="pill" style={{ background: 'var(--gold)' }}>COMPLETE</span> : <span style={{ fontWeight: 600 }}>{m.value} / {m.target}</span>}</div>
            {!done && <Bar value={m.value / m.target} color={COLORS[m.stat]} />}
          </div>
        );
      })}
      <div class="row" style={{ alignItems: 'baseline' }}><h2>Challenges</h2><span class="small muted">{doneCh} of {ch.length} done</span></div>
      <div class="grid2">
        {ch.map((c) => {
          const done = c.value >= c.target;
          return (
            <div class="card col" style={{ gap: 6, opacity: done ? 1 : 0.85 }}>
              <Icon name={done ? 'medal' : 'lock'} size={26} color={done ? 'var(--gold)' : '#9A86B0'} />
              <span style={{ fontSize: 13, fontWeight: 600 }}>{c.title}</span>
              <span class="small muted">{done ? 'Unlocked' : `${Math.min(c.value, c.target)} / ${c.target}`}</span>
            </div>
          );
        })}
      </div>
      <span class="small muted">Completing challenges unlocks color themes in Settings: 3 for Sunset, 6 for Ocean, all 10 for Gold.</span>
    </div>
  );
}
