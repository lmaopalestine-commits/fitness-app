import { useState } from 'preact/hooks';
import { useStore } from '../store';
import * as E from '../engine';
import { WEEKDAYS, addDays, parseDate, today, weekdayIndex } from '../dates';
import { Bar, Icon, Logo, Ring, STAT_META, Stars, fmtHours, fmtTarget } from '../ui';
import { ProteinSheet, SleepSheet, WalkSheet } from './Sheets';
import type { PlanDay } from '../types';

function estMinutes(d: PlanDay) {
  return Math.max(10, Math.round(d.exercises.reduce((a, e) => a + e.sets * (45 + e.restSec), 0) / 60 / 5) * 5);
}

export function Today({ onStart }: { onStart: (d: PlanDay) => void }) {
  const { data, now } = useStore();
  const p = data.profile!, plan = data.plan!;
  const t = today(now);
  const [sheet, setSheet] = useState<'sleep' | 'protein' | 'walk' | 'pick' | null>(null);
  const stats = E.computeStats(data.sessions, data.dailies, p, t);
  const xp = E.totalXp(data.sessions, data.dailies, p);
  const { rank } = E.rankOf(xp);
  const heat = E.heatStars(plan, data.sessions, t);
  const planned = E.plannedForDate(plan, t);
  const workout = planned.find((d) => d.kind !== 'walk');
  const walk = planned.find((d) => d.kind === 'walk');
  const doneToday = data.sessions.filter((s) => s.date === t && s.completed);
  const workoutDone = workout && doneToday.some((s) => s.dayId === workout.id);
  const walkDone = doneToday.some((s) => s.kind === 'walk');
  const win = E.strengthWindow(data.sessions, data.dailies, p, now);
  const bonus = E.sleepBonus(data.dailies, p, t);
  const goal = E.weeklyPlanCounts(plan);
  const daily = data.dailies.find((d) => d.date === t);
  const target = E.proteinTarget(p);
  const nextPlanned = (() => {
    for (let i = 1; i <= 7; i++) { const d = addDays(t, i); const w = E.plannedForDate(plan, d).find((x) => x.kind !== 'walk'); if (w) return { day: w, wd: WEEKDAYS[weekdayIndex(d)] }; }
    return null;
  })();
  const hoursUntil = win.opensAt ? Math.max(1, Math.ceil((win.opensAt.getTime() - now.getTime()) / 3600_000)) : 0;
  const ski = p.goal === 'ski' ? E.skiCountdown(p.goalDate, t) : null;
  const dateLabel = parseDate(t).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' });

  return (
    <div class="screen with-nav">
      <div class="row">
        <Logo />
        <div class="col" style={{ alignItems: 'flex-end', gap: 2 }}>
          <span class="display" style={{ fontSize: 15, color: '#C9B8DC', letterSpacing: 1 }}>RANK {rank}</span>
          <Stars n={heat} />
        </div>
      </div>
      <div class="col" style={{ gap: 2 }}>
        <span class="small muted">{dateLabel}</span>
        <h1>{workout ? "Today's workout" : 'Today'}</h1>
      </div>
      {ski && (
        <div class="card row" style={{ gap: 14, alignItems: 'center', justifyContent: 'flex-start' }}>
          <div class="col" style={{ alignItems: 'center', minWidth: 64 }}>
            <span class="big" style={{ fontSize: 34, lineHeight: 1 }}>{Math.max(0, ski.daysLeft)}</span>
            <span class="tiny muted">{ski.daysLeft === 1 ? 'DAY' : 'DAYS'}</span>
          </div>
          <div class="col" style={{ gap: 2 }}>
            <span class="display" style={{ fontSize: 17 }}>Ski trip · {ski.phase}</span>
            <span class="small soft" style={{ lineHeight: 1.35 }}>{ski.tip}</span>
          </div>
        </div>
      )}

      {workout && !workoutDone && (
        <div class="stripes"><div class="card col" style={{ gap: 8 }}>
          <div class="row" style={{ alignItems: 'flex-start' }}>
            <div class="col" style={{ gap: 0 }}>
              <span class="display" style={{ fontSize: 22 }}>{workout.name}</span>
              <span class="small muted">This week: {stats[0].thisWeek} of {goal.strength} done · about {estMinutes(workout)} min</span>
            </div>
            <span class="pill" style={{ background: win.open ? 'var(--strength-l)' : 'var(--muted)' }}>{win.open ? 'WINDOW OPEN' : `RECOVERING ${hoursUntil} H`}</span>
          </div>
          <div class="list">
            {workout.exercises.map((e) => <div class="list-row" style={{ minHeight: 34 }}><span>{e.name}</span><span class="soft">{fmtTarget(e)}</span></div>)}
            {workout.exercises.length === 0 && <span class="small muted" style={{ padding: '8px 0' }}>No exercises yet. Add them in My Plan.</span>}
          </div>
          {!win.open && <span class="small muted">Still recovering. You can train anyway; it counts the same for your weekly level.</span>}
          <button type="button" class="btn" disabled={workout.exercises.length === 0} onClick={() => onStart(workout)}>Start workout</button>
        </div></div>
      )}
      {workout && workoutDone && (
        <div class="card row" style={{ boxShadow: 'inset 0 0 0 2px var(--gold)' }}>
          <div class="col" style={{ gap: 2 }}><span class="display" style={{ fontSize: 22 }}>{workout.name}: done</span><span class="small muted">Nice work. {nextPlanned ? `Next: ${nextPlanned.day.name} on ${nextPlanned.wd}.` : ''}</span></div>
          <Icon name="check" size={28} color="var(--gold)" width={3} />
        </div>
      )}
      {!workout && (
        <div class="card col">
          <span class="display" style={{ fontSize: 22 }}>{planned.length ? 'No gym today' : 'Rest day'}</span>
          <span class="small muted">{doneToday.some((s) => s.kind !== 'walk') ? 'Bonus workout done today. ' : ''}{nextPlanned ? `Next workout: ${nextPlanned.day.name} on ${nextPlanned.wd}.` : 'No workouts scheduled yet. Set up your week in My Plan.'}</span>
          {plan.days.some((d) => d.kind !== 'walk' && d.exercises.length) && <button type="button" class="btn secondary small" style={{ width: '100%' }} onClick={() => setSheet('pick')}>Train anyway</button>}
        </div>
      )}

      <div class="grid3">
        {stats.map((s) => {
          const m = STAT_META[s.key];
          return (
            <div class="card col" style={{ alignItems: 'center', gap: 4, padding: '10px 6px' }}>
              <Ring size={64} stroke={6} value={s.progress} color={m.color} gold={bonus && s.key !== 'focus'}>
                <Icon name={m.icon} size={22} color={m.color} />
              </Ring>
              <span class="display" style={{ fontSize: 15 }}>{m.label}</span>
              <span class="tiny" style={{ color: m.light, fontWeight: 600 }}>LV {s.level} · {s.level >= 4 ? 'MAX' : `${Math.round(s.progress * 100)}%`}</span>
            </div>
          );
        })}
      </div>
      {bonus && <span class="tiny" style={{ color: 'var(--gold)', marginTop: -6 }}>Gold edge: slept {p.sleepTargetH} h+, so today's training earns +25% XP.</span>}

      <div class="card list" style={{ padding: '4px 14px' }}>
        <div class="list-row">
          <div class="col" style={{ gap: 4, flex: 1 }}><span style={{ fontWeight: 600 }}>Protein</span><span class="small muted">{daily?.proteinG ?? 0} / {target} g</span><Bar value={(daily?.proteinG ?? 0) / target} /></div>
          <button type="button" class="btn secondary small" onClick={() => setSheet('protein')}>+ Add</button>
        </div>
        <div class="list-row">
          <div class="col" style={{ gap: 2 }}><span style={{ fontWeight: 600 }}>Walk / jog</span><span class="small muted">{walkDone ? 'Done today' : walk ? `Plan: ${walk.walkMinutes} min` : 'Not planned today'}</span></div>
          {walkDone ? <Icon name="check" size={24} color="var(--cardio)" width={3} />
            : <button type="button" class="btn secondary small" onClick={() => setSheet('walk')}>{walk ? 'Done ✓' : 'Log'}</button>}
        </div>
        <div class="list-row">
          <div class="col" style={{ gap: 2 }}><span style={{ fontWeight: 600 }}>Sleep</span><span class="small muted">Last night</span></div>
          {daily?.sleepH != null ? <button type="button" style={{ background: 'none', border: 'none', color: 'var(--focus-l)', fontWeight: 600 }} onClick={() => setSheet('sleep')}>{fmtHours(daily.sleepH)}</button>
            : <button type="button" class="btn secondary small" onClick={() => setSheet('sleep')}>Log</button>}
        </div>
      </div>

      {sheet === 'sleep' && <SleepSheet onClose={() => setSheet(null)} />}
      {sheet === 'protein' && <ProteinSheet onClose={() => setSheet(null)} />}
      {sheet === 'walk' && <WalkSheet planned={walk?.walkMinutes ?? 30} dayId={walk?.id ?? null} onClose={() => setSheet(null)} />}
      {sheet === 'pick' && (
        <div class="overlay" onClick={() => setSheet(null)}><div class="sheet" onClick={(e) => e.stopPropagation()}>
          <h2>Which workout?</h2>
          {plan.days.filter((d) => d.kind !== 'walk' && d.exercises.length).map((d) => (
            <button type="button" class="card row" style={{ border: 'none', background: 'var(--card2)' }} onClick={() => { setSheet(null); onStart(d); }}>
              <span style={{ fontWeight: 600 }}>{d.name}</span><span class="small muted">{d.exercises.length} exercises</span>
            </button>
          ))}
        </div></div>
      )}
    </div>
  );
}
