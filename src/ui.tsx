import type { ComponentChildren } from 'preact';

const P = { fill: 'none', 'stroke-width': 2.2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' } as const;
export const icons = {
  heart: <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21.2l8.8-8.8a5.5 5.5 0 0 0 0-7.8z" />,
  bolt: <polygon points="13 2 4 14 11 14 10 22 20 9 13 9 13 2" />,
  eye: <><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></>,
  today: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="4" /></>,
  plan: <><rect x="5" y="4" width="14" height="17" rx="2" /><path d="M9 4V2h6v2" /><line x1="9" y1="10" x2="15" y2="10" /><line x1="9" y1="14" x2="15" y2="14" /></>,
  flag: <><path d="M4 22V4" /><path d="M4 4h13l-2 4 2 4H4" /></>,
  chart: <><line x1="6" y1="20" x2="6" y2="12" /><line x1="12" y1="20" x2="12" y2="6" /><line x1="18" y1="20" x2="18" y2="14" /></>,
  gear: <><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1" /></>,
  check: <polyline points="4 12 10 18 20 6" />,
  moon: <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />,
  medal: <><circle cx="12" cy="9" r="6" /><polyline points="8.5 14 7 22 12 19 17 22 15.5 14" /></>,
  lock: <><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></>,
  up: <polyline points="6 15 12 9 18 15" />,
  down: <polyline points="6 9 12 15 18 9" />,
  trash: <><polyline points="3 6 5 6 21 6" /><path d="M19 6l-1 14H6L5 6" /><path d="M10 11v6M14 11v6" /></>,
  close: <><line x1="6" y1="6" x2="18" y2="18" /><line x1="18" y1="6" x2="6" y2="18" /></>,
  trend: <><polyline points="3 17 9 11 13 15 21 7" /><polyline points="15 7 21 7 21 13" /></>,
};
export function Icon({ name, size = 22, color = 'currentColor', width }: { name: keyof typeof icons; size?: number; color?: string; width?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" stroke={color} {...P} stroke-width={width ?? P['stroke-width']}>{icons[name]}</svg>;
}

export const STAT_META = {
  strength: { label: 'Strength', color: 'var(--strength)', light: 'var(--strength-l)', icon: 'heart' as const, bar: 'Health' },
  cardio: { label: 'Cardio', color: 'var(--cardio)', light: 'var(--cardio-l)', icon: 'bolt' as const, bar: 'Stamina' },
  focus: { label: 'Focus', color: 'var(--focus)', light: 'var(--focus-l)', icon: 'eye' as const, bar: 'Focus' },
};

export function Ring({ size, stroke, value, color, gold, children }: { size: number; stroke: number; value: number; color: string; gold?: boolean; children?: ComponentChildren }) {
  const r = (size - stroke) / 2 - (gold ? 3 : 0);
  const len = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(1, value));
  return (
    <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        {gold && <circle cx={size / 2} cy={size / 2} r={size / 2 - 1} fill="none" stroke="var(--gold)" stroke-width="2" stroke-dasharray="3 5" />}
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--card2)" stroke-width={stroke} />
        {v > 0 && <circle class="ring-fill" style={{ '--len': len } as any} cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} stroke-width={stroke}
          stroke-linecap="round" stroke-dasharray={`${len * v} ${len}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} />}
      </svg>
      <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{children}</div>
    </div>
  );
}

export function Stars({ n, size = 14 }: { n: number; size?: number }) {
  return (
    <div style={{ display: 'flex', gap: 2 }} role="img" aria-label={`Heat ${n} of 5 stars`}>
      {[0, 1, 2, 3, 4].map((i) => (
        <svg key={i} width={size} height={size} viewBox="0 0 24 24" fill={i < n ? 'var(--gold)' : '#4A3560'} aria-hidden="true">
          <polygon points="12 2 15 9 22 9 16.5 14 18.5 21 12 17 5.5 21 7.5 14 2 9 9 9" />
        </svg>
      ))}
    </div>
  );
}

export function Bar({ value, color }: { value: number; color?: string }) {
  return <div class="bar"><div style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%`, background: color }} /></div>;
}

export function Logo() {
  return (
    <div class="row" style={{ gap: 10, justifyContent: 'flex-start' }}>
      <div style={{ width: 34, height: 34, borderRadius: 9, background: 'repeating-linear-gradient(135deg, var(--accent) 0 6px, var(--accent-2) 6px 12px)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Icon name="trend" size={20} color="#fff" width={2.4} />
      </div>
      <span class="display" style={{ fontSize: 24, fontWeight: 800, letterSpacing: 1.5 }}>FITNESS APP</span>
    </div>
  );
}

export function Stepper({ label, value, onChange, step = 1, min = 0, unit, fmt }: { label: string; value: number; onChange: (v: number) => void; step?: number; min?: number; unit?: string; fmt?: (v: number) => string }) {
  return (
    <div class="col" style={{ alignItems: 'center', gap: 6 }}>
      <span class="small muted" style={{ letterSpacing: 1 }}>{label.toUpperCase()}</span>
      <div class="row" style={{ gap: 10 }}>
        <button type="button" class="step" aria-label={`Less ${label}`} onClick={() => onChange(Math.max(min, Math.round((value - step) * 100) / 100))}>−</button>
        <span class="big" style={{ minWidth: 70, textAlign: 'center' }}>{fmt ? fmt(value) : value}</span>
        <button type="button" class="step" aria-label={`More ${label}`} onClick={() => onChange(Math.round((value + step) * 100) / 100)}>+</button>
      </div>
      {unit && <span class="small muted">{unit}</span>}
    </div>
  );
}

export function fmtKg(kg: number | null) { return kg == null ? 'bodyweight' : `${+kg.toFixed(2)} kg`; }
export function fmtTarget(ex: { sets: number; reps: number | null; seconds: number | null; weightKg: number | null }) {
  const base = ex.seconds != null ? `${ex.sets} × ${ex.seconds} s` : `${ex.sets} × ${ex.reps}`;
  return ex.weightKg != null ? `${base} · ${+ex.weightKg.toFixed(2)} kg` : base;
}
export function fmtHours(h: number) {
  const hh = Math.floor(h), mm = Math.round((h - hh) * 60);
  return mm ? `${hh} h ${mm}` : `${hh} h`;
}
