import { useState } from 'react';
import { ArrowRight, ArrowUpRight, Check } from 'lucide-react';
import type { HealthStatus } from '../api';

interface HeroScenario {
  id: string;
  tab: string;
  orderLabel: string;
  amount: string;
  pin: string;
  city: string;
  tier: string;
  payment: string;
  address: string;
  score: number;
  action: string;
  actionTone: 'safe' | 'warn' | 'risk';
  signals: { label: string; impact: string; pct: number; detail: string }[];
}

const SCENARIOS: HeroScenario[] = [
  {
    id: 'rural',
    tab: 'PIN 800001',
    orderLabel: '#SG-4082',
    amount: '₹2,499',
    pin: '800001',
    city: 'Patna · Rural belt',
    tier: 'Tier 3',
    payment: 'COD · New customer',
    address: 'Village Rampur, near Badi Masjid, Chowk',
    score: 68,
    action: 'Require OTP + prepay nudge',
    actionTone: 'warn',
    signals: [
      {
        label: 'High-RTO PIN cluster',
        impact: '+26 pts',
        pct: 68,
        detail: 'Tier-3 region averages higher return rates on unverified COD parcels.',
      },
      {
        label: 'First-time buyer (23:00)',
        impact: '+24 pts',
        pct: 62,
        detail: 'Zero prior delivery history combined with late-night checkout.',
      },
      {
        label: 'Rural landmark format',
        impact: '+18 pts',
        pct: 46,
        detail: 'Valid regional landmark detected — kept off auto-block.',
      },
    ],
  },
  {
    id: 'blocked',
    tab: 'PIN 110001',
    orderLabel: '#SG-4104',
    amount: '₹4,999',
    pin: '110001',
    city: 'New Delhi · Central',
    tier: 'Tier 1',
    payment: 'COD · Discount applied',
    address: 'xxxxx',
    score: 91,
    action: 'Block COD · Ask for UPI',
    actionTone: 'risk',
    signals: [
      {
        label: 'Unusable delivery address',
        impact: '+44 pts',
        pct: 92,
        detail: 'Placeholder characters detected — courier would fail delivery attempt.',
      },
      {
        label: 'High ticket + 02:00 order',
        impact: '+29 pts',
        pct: 70,
        detail: '₹4,999 electronics COD order placed off-peak by a new account.',
      },
      {
        label: 'Discount + COD combo',
        impact: '+18 pts',
        pct: 48,
        detail: 'Elevated abandonment risk when no upfront commitment is made.',
      },
    ],
  },
  {
    id: 'safe',
    tab: 'PIN 560001',
    orderLabel: '#SG-4091',
    amount: '₹1,200',
    pin: '560001',
    city: 'Bengaluru · Indiranagar',
    tier: 'Tier 1',
    payment: 'UPI · Repeat buyer',
    address: '12 MG Road, near Metro Station, Bengaluru',
    score: 11,
    action: 'Dispatch immediately',
    actionTone: 'safe',
    signals: [
      {
        label: 'Verified repeat buyer',
        impact: '+4 pts',
        pct: 12,
        detail: '8 successful deliveries completed on this account with zero RTOs.',
      },
      {
        label: 'Complete metro address',
        impact: '+4 pts',
        pct: 12,
        detail: 'Street, locality, and landmark match postal validation rules.',
      },
      {
        label: 'Prepaid via UPI',
        impact: '+3 pts',
        pct: 9,
        detail: 'Upfront payment removes refusal-at-door risk.',
      },
    ],
  },
];

const HOW_IT_WORKS = [
  {
    num: '01',
    title: 'Score the order before dispatch',
    desc: 'Combines cart value, order hour, customer history, PIN-code tier, and address completeness using a trained LightGBM classifier paired with deterministic rules.',
  },
  {
    num: '02',
    title: 'Respect rural Indian addresses',
    desc: 'Landmark-based addresses like "near Masjid, Chowk" are common outside metros. SentinelGuard separates genuine rural phrasing from placeholder gibberish.',
  },
  {
    num: '03',
    title: 'Pick the lowest-friction action',
    desc: 'Instead of blindly blocking COD, orders route cleanly to Allow COD, Offer Prepay Discount, Require OTP, Flag Review, or Block COD.',
  },
  {
    num: '04',
    title: 'Model real rupee savings',
    desc: 'Forward and reverse courier charges add up fast. Use the Cost-Benefit Optimizer to estimate net savings per 1,000 orders for your own store.',
  },
];

const TOOLS = [
  {
    label: 'Live Demo',
    title: 'Score a single order',
    desc: 'Edit cart value, PIN tier, payment method, and address to see live risk output.',
    view: 'demo' as const,
  },
  {
    label: 'Cost-Benefit',
    title: 'Estimate ₹ savings',
    desc: 'Adjust monthly volume, AOV, and courier costs to model net RTO recovery.',
    view: 'optimizer' as const,
  },
  {
    label: 'Batch Simulation',
    title: 'Test hundreds at once',
    desc: 'Run bulk synthetic orders and inspect score distributions and action splits.',
    view: 'batch' as const,
  },
  {
    label: 'API Sandbox',
    title: 'Inspect REST payloads',
    desc: 'Copy request/response schemas and preview Razorpay checkout integration.',
    view: 'api' as const,
  },
];

export function Landing({
  onNavigate,
  health,
}: {
  onNavigate: (view: 'demo' | 'optimizer' | 'batch' | 'api') => void;
  health: HealthStatus | null;
}) {
  const [selected, setSelected] = useState<string>('rural');
  const scenario = SCENARIOS.find((s) => s.id === selected) ?? SCENARIOS[0];

  const toneStyle =
    scenario.actionTone === 'risk'
      ? {
          badge: 'bg-danger-500/10 text-danger-400 border border-danger-500/25',
          score: 'text-danger-400',
          bar: '#b91c1c',
        }
      : scenario.actionTone === 'warn'
        ? {
            badge: 'bg-[#fff1e8] text-[#c2410c] border border-[#fed7aa] dark:bg-[#ea580c]/15 dark:text-[#fb923c] dark:border-[#fb923c]/30',
            score: 'text-[#c2410c] dark:text-[#fb923c]',
            bar: '#c2410c',
          }
        : {
            badge: 'bg-[#e6f4f1] text-[#0f766e] border border-[#99f6e4] dark:bg-[#2dd4bf]/15 dark:text-[#5eead4] dark:border-[#2dd4bf]/30',
            score: 'text-[#0f766e] dark:text-[#2dd4bf]',
            bar: '#0f766e',
          };

  return (
    <div className="mx-auto max-w-6xl px-5 sm:px-8">
      {/* Hero */}
      <section className="grid items-center gap-12 py-14 sm:py-20 lg:grid-cols-12 lg:gap-12 lg:py-24">
        <div className="lg:col-span-6">
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[#c2410c] dark:text-[#fb923c]">
            COD &amp; RTO Risk Engine · India
          </p>

          <h1 className="font-display mt-5 text-[2.8rem] font-normal leading-[1.05] text-ink-100 sm:text-[3.55rem] lg:text-[4rem]">
            Stop return-to-origin losses{' '}
            <em className="italic text-[#c2410c] dark:text-[#fb923c]">before</em> the parcel
            leaves.
          </h1>

          <p className="mt-6 max-w-lg text-[15.5px] leading-[1.68] text-ink-400">
            Every unverified Cash-on-Delivery order risks two-way shipping and dead inventory.
            SentinelGuard scores Indian e-commerce orders in real time — turning PIN code tier,
            address quality, and order history into a clear checkout action.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('demo')}
              className="btn-primary h-11 px-6 text-[14px]"
            >
              Try live order scorer
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('optimizer')}
              className="btn-outline h-11 px-5 text-[14px]"
            >
              Calculate ₹ savings
            </button>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] text-ink-500">
            <span className="inline-flex items-center gap-1.5">
              <Check className="h-3.5 w-3.5 text-[#0f766e] dark:text-[#2dd4bf]" /> LightGBM + rules
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Check className="h-3.5 w-3.5 text-[#0f766e] dark:text-[#2dd4bf]" /> Rural address fallback
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Check className="h-3.5 w-3.5 text-[#0f766e] dark:text-[#2dd4bf]" /> Razorpay-ready flow
            </span>
          </div>
        </div>

        {/* Authentic Indian Shipping Label / COD Risk Slip */}
        <div className="lg:col-span-6">
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <div className="inline-flex rounded-lg border border-ink-800 bg-ink-900/70 p-0.5 font-mono text-[11px]">
              {SCENARIOS.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSelected(s.id)}
                  className={`whitespace-nowrap rounded-md px-3 py-1 transition-colors ${
                    selected === s.id
                      ? 'bg-ink-100 font-semibold text-ink-950'
                      : 'text-ink-500 hover:text-ink-100'
                  }`}
                >
                  {s.tab}
                </button>
              ))}
            </div>
            <span className="hidden whitespace-nowrap font-mono text-[10.5px] text-ink-500 sm:inline">
              Sample dispatch slip
            </span>
          </div>

          <div className="sg-sheet overflow-hidden rounded-xl">
            {/* Top label strip */}
            <div className="flex items-center justify-between border-b border-ink-800 bg-ink-950/60 px-5 py-3">
              <span className="font-mono text-[11px] text-ink-500">
                {scenario.orderLabel} · {scenario.payment}
              </span>
              <span className="rounded bg-ink-800/70 px-2 py-0.5 font-mono text-[10px] font-medium text-ink-300">
                {scenario.tier}
              </span>
            </div>

            <div className="p-5 sm:p-6">
              {/* Amount + Score */}
              <div className="flex flex-wrap items-end justify-between gap-4 border-b border-ink-800 pb-5">
                <div>
                  <p className="text-[12px] font-medium text-ink-500">{scenario.city}</p>
                  <p className="mt-1 font-mono text-[32px] font-semibold leading-none tracking-tight text-ink-100 tabular-nums">
                    {scenario.amount}
                  </p>
                  <p className="mt-2 max-w-[290px] font-mono text-[11px] leading-snug text-ink-500">
                    “{scenario.address}”
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-ink-500">
                    RTO risk
                  </p>
                  <p
                    className={`mt-0.5 font-mono text-[34px] font-semibold leading-none tabular-nums ${toneStyle.score}`}
                  >
                    {scenario.score}
                    <span className="text-[13px] font-normal text-ink-500">/100</span>
                  </p>
                </div>
              </div>

              {/* Signals */}
              <p className="mt-4 text-[11px] font-semibold uppercase tracking-wider text-ink-500">
                Why it scored {scenario.score}
              </p>

              <div className="mt-3 space-y-3">
                {scenario.signals.map((sig) => (
                  <div key={sig.label}>
                    <div className="flex items-center justify-between text-[12.5px]">
                      <span className="font-semibold text-ink-100">{sig.label}</span>
                      <span className={`font-mono text-[12px] font-semibold tabular-nums ${toneStyle.score}`}>
                        {sig.impact}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11.5px] text-ink-500">{sig.detail}</p>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-sm bg-ink-800">
                      <div
                        className="h-full transition-all duration-300"
                        style={{ width: `${sig.pct}%`, backgroundColor: toneStyle.bar }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* Recommended action */}
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-ink-800 pt-4">
                <span className={`chip ${toneStyle.badge}`}>{scenario.action}</span>
                <button
                  type="button"
                  onClick={() => onNavigate('demo')}
                  className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#c2410c] hover:underline dark:text-[#fb923c]"
                >
                  Open live scorer <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
          <p className="mt-2.5 text-right font-mono text-[10.5px] text-ink-500">
            Example scenarios — live predictions run via the deployed API
          </p>
        </div>
      </section>

      {/* Facts Strip (live from /api/health when reachable) */}
      <section className="grid grid-cols-2 divide-y divide-ink-800 border-y border-ink-800 py-6 sm:grid-cols-4 sm:divide-x sm:divide-y-0">
        {[
          {
            value: health ? `${(health.pr_auc * 100).toFixed(1)}%` : 'LightGBM',
            label: health ? `PR-AUC (${health.model_version})` : 'Primary scoring model',
          },
          {
            value: health ? `${(health.precision * 100).toFixed(1)}%` : 'Tier 1–3',
            label: health ? 'Precision (live API)' : 'Indian PIN-code mapping',
          },
          {
            value: health ? `${(health.recall * 100).toFixed(1)}%` : '5 actions',
            label: health ? 'Recall (live API)' : 'Nuanced checkout routing',
          },
          {
            value: health
              ? `₹${Math.round(health.net_savings_per_1000_orders).toLocaleString('en-IN')}`
              : 'OTP / UPI',
            label: health ? 'Net savings / 1,000 orders' : 'Prepay conversion nudges',
          },
        ].map((stat, idx) => (
          <div key={stat.label} className={idx === 0 ? 'py-2 sm:pr-6' : 'py-2 sm:px-6'}>
            <p className="font-mono text-xl font-semibold tracking-tight text-ink-100">
              {stat.value}
            </p>
            <p className="mt-0.5 text-[12px] text-ink-500">{stat.label}</p>
          </div>
        ))}
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="scroll-mt-20 py-16 sm:py-24">
        <div className="max-w-xl">
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-ink-500">
            How it works
          </p>
          <h2 className="font-display mt-3 text-[2.2rem] leading-[1.08] text-ink-100 sm:text-[2.7rem]">
            Built for how Indian COD orders actually behave.
          </h2>
        </div>

        <div className="mt-10 grid divide-y divide-ink-800 border-t border-ink-800 md:grid-cols-2 md:gap-x-12">
          {HOW_IT_WORKS.map((item) => (
            <div key={item.num} className="flex gap-5 py-7">
              <span className="font-mono text-[12px] font-medium text-[#c2410c] dark:text-[#fb923c]">
                {item.num}
              </span>
              <div>
                <h3 className="text-[15.5px] font-semibold text-ink-100">{item.title}</h3>
                <p className="mt-2 text-[13.5px] leading-[1.65] text-ink-400">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Real Engineering Edge Case: rural_fallback_applied */}
        <div className="mt-12 rounded-xl border border-ink-800 bg-ink-900 p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-ink-800 pb-5">
            <div>
              <p className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[#c2410c] dark:text-[#fb923c]">
                Field edge case · found &amp; fixed
              </p>
              <h3 className="font-display mt-2 text-[1.65rem] leading-tight text-ink-100">
                Why rural Indian addresses stopped getting flagged as gibberish
              </h3>
            </div>
            <span className="rounded-md border border-[#99f6e4] bg-[#e6f4f1] px-2.5 py-1 font-mono text-[11px] font-medium text-[#0f766e] dark:border-[#2dd4bf]/30 dark:bg-[#2dd4bf]/15 dark:text-[#5eead4]">
              rural_fallback_applied
            </span>
          </div>

          <p className="mt-4 max-w-3xl text-[13.5px] leading-relaxed text-ink-400">
            Addresses outside metro cities rarely have house numbers or formal street names. An
            early heuristic scored{' '}
            <span className="font-mono text-[12px] text-ink-200">
              “Village Rampur, near Badi Masjid, Chowk”
            </span>{' '}
            the same as placeholder input like{' '}
            <span className="font-mono text-[12px] text-ink-200">“xxxxx”</span> — unfairly pushing
            Tier-3 COD buyers toward outright blocks. Adding a PIN-tier landmark fallback resolved
            the false positive rate without loosening protection against gibberish.
          </p>

          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <div className="rounded-lg border border-danger-500/25 bg-danger-500/5 p-4">
              <p className="font-mono text-[10.5px] font-semibold uppercase tracking-wider text-danger-400">
                Before the fix
              </p>
              <p className="mt-1.5 font-mono text-[15px] font-semibold text-ink-100">
                Address score: ~5 / 100
              </p>
              <p className="mt-1 text-[12.5px] text-ink-400">
                Missing house number triggered a harsh penalty → pushed valid rural buyers toward{' '}
                <strong className="text-ink-200">BLOCK_COD</strong>.
              </p>
            </div>
            <div className="rounded-lg border border-[#99f6e4] bg-[#e6f4f1]/60 p-4 dark:border-[#2dd4bf]/30 dark:bg-[#2dd4bf]/10">
              <p className="font-mono text-[10.5px] font-semibold uppercase tracking-wider text-[#0f766e] dark:text-[#5eead4]">
                After the fix
              </p>
              <p className="mt-1.5 font-mono text-[15px] font-semibold text-ink-100">
                Address score: 70+ / 100
              </p>
              <p className="mt-1 text-[12.5px] text-ink-400">
                Tier-3 landmark phrasing recognized → routed fairly to{' '}
                <strong className="text-ink-200">MEDIUM risk</strong> (OTP / prepaid nudge) instead
                of blocking.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('demo')}
            className="mt-5 inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#c2410c] hover:underline dark:text-[#fb923c]"
          >
            Test the “Rural Buyer, Valid Address” preset in Live Demo
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </section>

      {/* Explore the Engine */}
      <section className="border-t border-ink-800 py-16 sm:py-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-ink-500">
              Inside SentinelGuard
            </p>
            <h2 className="font-display mt-2 text-[2.1rem] leading-[1.08] text-ink-100">
              Four focused tools, zero clutter.
            </h2>
          </div>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {TOOLS.map((tool) => (
            <button
              key={tool.view}
              type="button"
              onClick={() => onNavigate(tool.view)}
              className="card card-hover group flex flex-col justify-between p-5 text-left"
            >
              <div>
                <p className="font-mono text-[11px] font-medium text-[#c2410c] dark:text-[#fb923c]">
                  {tool.label}
                </p>
                <h3 className="mt-2.5 text-[15px] font-semibold text-ink-100">{tool.title}</h3>
                <p className="mt-1.5 text-[13px] leading-relaxed text-ink-400">{tool.desc}</p>
              </div>
              <span className="mt-5 inline-flex items-center gap-1 text-[12px] font-medium text-ink-200 group-hover:text-[#c2410c] dark:group-hover:text-[#fb923c]">
                Open <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Closing CTA */}
      <section className="pb-20 pt-2">
        <div
          className="flex flex-col items-start justify-between gap-8 rounded-xl border border-ink-800 p-8 sm:p-12 md:flex-row md:items-center"
          style={{ backgroundColor: 'var(--sg-cta-bg)', color: 'var(--sg-cta-fg)' }}
        >
          <div className="max-w-xl">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#fb923c]">
              Try it now
            </p>
            <h2 className="font-display mt-3 text-[2.1rem] leading-[1.08] sm:text-[2.55rem]">
              Test an order against the live RTO scoring engine.
            </h2>
            <p className="mt-3 text-[14px] leading-relaxed" style={{ color: 'var(--sg-cta-muted)' }}>
              Switch between metro prepaid, rural landmark COD, and suspicious placeholder
              addresses — or enter your own scenario.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onNavigate('demo')}
              className="btn-terra h-11 px-6 text-[14px]"
            >
              Launch live demo
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('batch')}
              className="inline-flex h-11 items-center justify-center rounded-lg border border-white/20 px-5 text-[14px] font-medium text-white transition-colors hover:bg-white/10"
            >
              Batch simulation
            </button>
          </div>
        </div>
      </section>

      {/* Clean Footer */}
      <footer className="border-t border-ink-800 py-8">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <p className="text-[13px] font-semibold text-ink-100">
            SentinelGuard{' '}
            <span className="font-normal text-ink-500">· COD &amp; RTO Risk Engine</span>
          </p>
          <div className="flex flex-wrap items-center gap-5 text-[12.5px] text-ink-500">
            <a
              href="https://iamgautamdutta.github.io/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-0.5 hover:text-ink-100"
            >
              Portfolio <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
            <a
              href="https://github.com/iamgautamdutta/sentinelguard-Razorpay"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-0.5 hover:text-ink-100"
            >
              GitHub <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </div>
          <p className="font-mono text-[11px] text-ink-500">
            MIT · Built by Gautam Dutta · 2027
          </p>
        </div>
      </footer>
    </div>
  );
}
