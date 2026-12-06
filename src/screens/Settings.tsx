import { useEffect, useState } from 'preact/hooks';
import { useStore } from '../store';
import * as E from '../engine';
import { exportAll } from '../db';
import { today } from '../dates';
import { disablePush, enablePush, isIOS, isStandalone, pushEnabled, pushSupported, sendTestPush } from '../push';
import { ProfileForm } from './Onboarding';
import { Sheet } from './Sheets';
import type { Profile, Reminders } from '../types';

const REM_LABELS: Record<keyof Reminders, string> = {
  sleep: 'Morning sleep check', workout: 'Workout check (workout days)', walk: 'Walk check (walk days)', protein: 'Protein check (if under target)', recap: 'Weekly recap (Sundays)',
};

export function Settings() {
  const { data, actions } = useStore();
  const p = data.profile!;
  const [editProfile, setEditProfile] = useState(false);
  const [push, setPush] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => { pushEnabled().then(setPush); }, []);
  const stats = E.computeStats(data.sessions, data.dailies, p, today());
  const unlocked = E.challenges(data.sessions, data.dailies, p, stats, E.heatStars(data.plan!, data.sessions, today())).filter((c) => c.value >= c.target).length;
  const save = (np: Profile) => actions.saveProfile(np);
  const setRem = (k: keyof Reminders, v: Partial<Reminders[keyof Reminders]>) => save({ ...p, reminders: { ...p.reminders, [k]: { ...p.reminders[k], ...v } } });

  const togglePush = async () => {
    setBusy(true);
    try {
      if (push) { await disablePush(); setPush(false); actions.toast('Reminders turned off.'); }
      else { await enablePush(data); setPush(true); actions.toast('Reminders are on.'); }
    } catch (e: any) { actions.toast(e.message ?? 'Something went wrong.'); }
    setBusy(false);
  };
  const doExport = async () => {
    const blob = new Blob([JSON.stringify(await exportAll())], { type: 'application/json' });
    const file = new File([blob], `fitness-app-backup-${new Date().toISOString().slice(0, 10)}.json`, { type: 'application/json' });
    if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file] }).catch(() => {}); }
    else { const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; a.click(); }
  };
  const doImport = (e: Event) => {
    const f = (e.currentTarget as HTMLInputElement).files?.[0];
    if (!f) return;
    if (!confirm('Replace all data on this phone with this backup?')) return;
    f.text().then((t) => actions.importBackup(JSON.parse(t))).then(() => actions.toast('Backup restored.')).catch((err) => actions.toast(err.message ?? 'Could not read that file.'));
  };

  return (
    <div class="screen with-nav">
      <h1>Settings</h1>
      <div class="card list" style={{ padding: '4px 14px' }}>
        <span class="display muted" style={{ fontSize: 16, padding: '6px 0', border: 'none' }}>Profile and targets</span>
        <button type="button" class="list-row" style={{ background: 'none', border: 'none', width: '100%' }} onClick={() => setEditProfile(true)}><span>Profile</span><span class="soft">{p.name} · {p.weightKg} kg ›</span></button>
        <div class="list-row"><span>Protein per day</span><span class="soft">{E.proteinTarget(p)} g · {p.proteinPerKg} g/kg</span></div>
        <div class="list-row"><span>Sleep per night</span>
          <select aria-label="Sleep target" style={{ width: 90, height: 36 }} value={p.sleepTargetH} onChange={(e) => save({ ...p, sleepTargetH: parseFloat(e.currentTarget.value) })}>
            {[6, 6.5, 7, 7.5, 8, 8.5, 9].map((h) => <option value={h}>{h} h</option>)}
          </select></div>
      </div>

      <div class="card list" style={{ padding: '4px 14px' }}>
        <div class="list-row" style={{ border: 'none' }}><span class="display muted" style={{ fontSize: 16 }}>Reminders</span>
          <button type="button" class="toggle" aria-label="Reminders" aria-pressed={push} disabled={busy} onClick={togglePush} /></div>
        {!pushSupported() || (isIOS() && !isStandalone()) ? (
          <div class="small soft" style={{ padding: '8px 0' }}>To get reminders on iPhone, open this page in Safari, tap Share, then Add to Home Screen, and open Fitness App from your home screen.</div>
        ) : null}
        {(Object.keys(REM_LABELS) as (keyof Reminders)[]).map((k) => (
          <div class="list-row">
            <span style={{ flex: 1 }}>{REM_LABELS[k]}</span>
            <input type="time" aria-label={`${REM_LABELS[k]} time`} style={{ width: 118, height: 38, fontSize: 15, padding: '0 8px' }} value={p.reminders[k].time} onChange={(e) => setRem(k, { time: e.currentTarget.value })} />
            <button type="button" class="toggle" aria-label={REM_LABELS[k]} aria-pressed={p.reminders[k].enabled} onClick={() => setRem(k, { enabled: !p.reminders[k].enabled })} />
          </div>
        ))}
        {push && <button type="button" class="btn ghost" onClick={() => sendTestPush().then(() => actions.toast('Test sent. It should arrive in a few seconds.')).catch((e) => actions.toast(e.message))}>Send a test notification</button>}
      </div>

      <div class="card col">
        <span class="display muted" style={{ fontSize: 16 }}>Theme</span>
        <div class="grid2">
          {E.THEMES.map((th) => {
            const locked = unlocked < th.need;
            return <button type="button" class={`chip ${p.theme === th.id ? 'on' : ''}`} disabled={locked} aria-pressed={p.theme === th.id} style={{ opacity: locked ? 0.55 : 1, display: 'flex', alignItems: 'center', gap: 8, justifyContent: 'center', height: 'auto', minHeight: 44, padding: '6px 10px' }} onClick={() => save({ ...p, theme: th.id })}><span style={{ width: 12, height: 12, borderRadius: 6, background: th.accent, flexShrink: 0 }} />{th.name}{locked ? ` (${th.need} challenges)` : ''}</button>;
          })}
        </div>
      </div>

      <div class="card col" style={{ gap: 8 }}>
        <span class="display muted" style={{ fontSize: 16 }}>Backup</span>
        <span class="small muted">Your data lives only on this phone. Export a backup now and then, for example to iCloud Drive.</span>
        <div class="grid2">
          <button type="button" class="btn secondary small" style={{ width: '100%' }} onClick={doExport}>Export data</button>
          <label class="btn secondary small" style={{ width: '100%', margin: 0, color: '#fff' }}>Import data<input type="file" accept="application/json,.json" style={{ display: 'none' }} onChange={doImport} /></label>
        </div>
      </div>
      <span class="tiny muted" style={{ textAlign: 'center' }}>Fitness App · your data never leaves this phone, except reminder times and done/not-done flags when reminders are on.</span>

      {editProfile && <Sheet onClose={() => setEditProfile(false)}><h2>Profile</h2><ProfileForm initial={p} cta="Save" onSave={(np) => { save(np); setEditProfile(false); }} /></Sheet>}
    </div>
  );
}
