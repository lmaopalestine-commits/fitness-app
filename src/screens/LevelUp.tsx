import { useStore } from '../store';
import { Icon, Ring, STAT_META } from '../ui';

export function LevelUpOverlay() {
  const { levelUp, actions } = useStore();
  if (!levelUp) return null;
  const m = STAT_META[levelUp.stat];
  const next = levelUp.stat === 'focus' ? 'more good days (7 h+ sleep and protein target)' : `${levelUp.level + 1} a week`;
  return (
    <div class="full" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 28, zIndex: 70 }}>
      <Ring size={190} stroke={12} value={1} color={m.color} gold><Icon name={m.icon} size={60} color={m.color} width={2} /></Ring>
      <div class="levelup-band" style={{ '--c': m.color } as any}>
        <span class="display" style={{ fontSize: 18, letterSpacing: 3 }}>LEVEL UP</span>
        <span class="display" style={{ fontSize: 56, fontWeight: 800, lineHeight: 1 }}>{m.label} LV {levelUp.level}</span>
      </div>
      <div class="col" style={{ alignItems: 'center', padding: '0 32px', textAlign: 'center', gap: 8 }}>
        <span style={{ fontWeight: 600, fontSize: 16 }}>Your {m.bar.toLowerCase()} bar just got longer.</span>
        <span class="small soft">{levelUp.level >= 4 ? 'Max level. Keep it up or it fades.' : `Averaging ${levelUp.score.toFixed(1)} a week over 4 weeks. Next level at ${next}. Keep it up or it fades.`}</span>
      </div>
      <div style={{ width: '100%', maxWidth: 360, padding: '0 20px' }}><button type="button" class="btn" onClick={actions.dismissLevelUp}>Continue</button></div>
    </div>
  );
}
