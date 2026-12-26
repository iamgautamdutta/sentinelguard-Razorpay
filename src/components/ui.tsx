import { useEffect, useState, type ReactNode } from 'react';
import { CheckCircle2, AlertTriangle, ShieldX, ShieldCheck, X } from 'lucide-react';
import type { RiskLevel, ActionType } from '../types';

/* ---------- Risk Gauge ---------- */

export function RiskGauge({ score, level }: { score: number; level: RiskLevel }) {
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    const start = display;
    const diff = score - start;
    const dur = 550;
    const t0 = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / dur);
      setDisplay(Math.round(start + diff * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [score]);

  const r = 68;
  const circ = 2 * Math.PI * r;
  const offset = circ - (display / 100) * circ;
  const color =
    level === 'CRITICAL'
      ? '#b91c1c'
      : level === 'HIGH'
        ? '#c2410c'
        : level === 'MEDIUM'
          ? '#d97706'
          : '#0f766e';

  return (
    <div className="relative flex items-center justify-center">
      <svg width="172" height="172" className="-rotate-90">
        <circle
          cx="86"
          cy="86"
          r={r}
          fill="none"
          strokeWidth="9"
          style={{ stroke: 'rgb(var(--ink-800))' }}
        />
        <circle
          cx="86"
          cy="86"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="9"
          strokeLinecap="butt"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          style={{ transition: 'stroke 0.35s ease' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-mono text-4xl font-semibold tabular-nums" style={{ color }}>
          {display}
        </span>
        <span className="mt-1 font-mono text-[10px] uppercase tracking-widest text-ink-500">
          of 100
        </span>
      </div>
    </div>
  );
}

/* ---------- Action Badge ---------- */

const ACTION_META: Record<ActionType, { label: string; cls: string; icon: typeof ShieldCheck }> = {
  ALLOW_COD: {
    label: 'Allow COD',
    cls: 'bg-[#e6f4f1] text-[#0f766e] border border-[#99f6e4] dark:bg-[#2dd4bf]/15 dark:text-[#5eead4] dark:border-[#2dd4bf]/30',
    icon: ShieldCheck,
  },
  OFFER_PREPAY_DISCOUNT: {
    label: 'Offer Prepay',
    cls: 'bg-[#eff6ff] text-[#1d4ed8] border border-[#bfdbfe] dark:bg-[#60a5fa]/15 dark:text-[#93c5fd] dark:border-[#60a5fa]/30',
    icon: AlertTriangle,
  },
  REQUIRE_OTP: {
    label: 'Require OTP',
    cls: 'bg-[#fef3c7] text-[#92400e] border border-[#fde68a] dark:bg-[#f59e0b]/15 dark:text-[#fcd34d] dark:border-[#f59e0b]/30',
    icon: AlertTriangle,
  },
  FLAG_REVIEW: {
    label: 'Flag Review',
    cls: 'bg-[#fff1e8] text-[#c2410c] border border-[#fed7aa] dark:bg-[#ea580c]/15 dark:text-[#fb923c] dark:border-[#fb923c]/30',
    icon: AlertTriangle,
  },
  BLOCK_COD: {
    label: 'Block COD',
    cls: 'bg-[#fee2e2] text-[#991b1b] border border-[#fecaca] dark:bg-[#ef4444]/15 dark:text-[#fca5a5] dark:border-[#ef4444]/30',
    icon: ShieldX,
  },
};

export function ActionBadge({ action }: { action: ActionType }) {
  const meta = ACTION_META[action];
  const Icon = meta.icon;
  return (
    <div className={`chip ${meta.cls}`}>
      <Icon className="w-3.5 h-3.5" /> {meta.label}
    </div>
  );
}

/* ---------- Risk Level Pill ---------- */

export function RiskLevelPill({ level }: { level: RiskLevel }) {
  const styles: Record<RiskLevel, string> = {
    LOW: 'bg-[#e6f4f1] text-[#0f766e] border-[#99f6e4] dark:bg-[#2dd4bf]/15 dark:text-[#5eead4] dark:border-[#2dd4bf]/30',
    MEDIUM: 'bg-[#fef3c7] text-[#92400e] border-[#fde68a] dark:bg-[#f59e0b]/15 dark:text-[#fcd34d] dark:border-[#f59e0b]/30',
    HIGH: 'bg-[#fff1e8] text-[#c2410c] border-[#fed7aa] dark:bg-[#ea580c]/15 dark:text-[#fb923c] dark:border-[#fb923c]/30',
    CRITICAL: 'bg-[#fee2e2] text-[#991b1b] border-[#fecaca] dark:bg-[#ef4444]/15 dark:text-[#fca5a5] dark:border-[#ef4444]/30',
  };
  return (
    <span className={`chip border font-mono ${styles[level]}`}>
      <span className="w-1.5 h-1.5 rounded-full bg-current" />
      {level}
    </span>
  );
}

/* ---------- Stat Card ---------- */

export function StatCard({
  label,
  value,
  sub,
  icon,
  accent = 'brand',
}: {
  label: string;
  value: ReactNode;
  sub?: string;
  icon?: ReactNode;
  accent?: 'brand' | 'accent' | 'warn' | 'danger';
}) {
  const ring: Record<string, string> = {
    brand: 'text-[#0f766e] bg-[#e6f4f1] dark:text-[#2dd4bf] dark:bg-[#2dd4bf]/10',
    accent: 'text-[#1d4ed8] bg-[#eff6ff] dark:text-[#60a5fa] dark:bg-[#60a5fa]/10',
    warn: 'text-[#c2410c] bg-[#fff1e8] dark:text-[#fb923c] dark:bg-[#fb923c]/10',
    danger: 'text-[#b91c1c] bg-[#fee2e2] dark:text-[#fb7185] dark:bg-[#fb7185]/10',
  };
  return (
    <div className="card card-hover p-5">
      <div className="flex items-start justify-between">
        <span className="label">{label}</span>
        {icon && <div className={`w-8 h-8 rounded-md flex items-center justify-center ${ring[accent]}`}>{icon}</div>}
      </div>
      <div className="font-mono text-2xl font-semibold mt-2 tabular-nums text-ink-100">{value}</div>
      {sub && <div className="text-xs text-ink-500 mt-1">{sub}</div>}
    </div>
  );
}

/* ---------- Modal ---------- */

export function Modal({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fade-in">
      <div className="absolute inset-0 bg-[#141619]/55 backdrop-blur-[2px]" onClick={onClose} />
      <div className="relative sg-sheet rounded-xl w-full max-w-md p-6 animate-slide-up">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-ink-100">{title}</h3>
          <button onClick={onClose} className="text-ink-500 hover:text-ink-100 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

/* ---------- Toast ---------- */

export function Toast({
  message,
  type = 'success',
}: {
  message: string;
  type?: 'success' | 'error' | 'info';
}) {
  const icons = {
    success: <CheckCircle2 className="w-4 h-4 text-[#0f766e] dark:text-[#2dd4bf]" />,
    error: <AlertTriangle className="w-4 h-4 text-danger-400" />,
    info: <AlertTriangle className="w-4 h-4 text-accent-400" />,
  };
  return (
    <div className="fixed bottom-6 right-6 z-50 animate-slide-up">
      <div className="sg-sheet rounded-lg px-4 py-3 flex items-center gap-3">
        {icons[type]}
        <span className="text-sm text-ink-200">{message}</span>
      </div>
    </div>
  );
}

/* ---------- Progress Bar ---------- */

export function ProgressBar({
  value,
  max = 100,
  color,
}: {
  value: number;
  max?: number;
  color?: string;
}) {
  const pct = Math.min(100, (value / max) * 100);
  return (
    <div className="h-1.5 rounded-sm bg-ink-800 overflow-hidden">
      <div
        className="h-full transition-all duration-500 ease-out"
        style={{ width: `${pct}%`, backgroundColor: color ?? '#0f766e' }}
      />
    </div>
  );
}
