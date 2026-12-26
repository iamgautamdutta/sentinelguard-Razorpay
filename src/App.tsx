import { useState, useEffect } from 'react';
import { Sun, Moon } from 'lucide-react';
import { checkHealth, type HealthStatus } from './api';
import { Landing } from './views/Landing';
import { LiveDemo } from './views/LiveDemo';
import { Optimizer } from './views/Optimizer';
import { BatchSim } from './views/BatchSim';
import { ApiSandbox } from './views/ApiSandbox';

type View = 'home' | 'demo' | 'optimizer' | 'batch' | 'api';

const NAV: { id: Exclude<View, 'home'>; label: string }[] = [
  { id: 'demo', label: 'Live Demo' },
  { id: 'optimizer', label: 'Cost-Benefit' },
  { id: 'batch', label: 'Batch Simulation' },
  { id: 'api', label: 'API Sandbox' },
];

const HASH_VIEWS = new Set<View>(['home', 'demo', 'optimizer', 'batch', 'api']);

function readInitialView(): View {
  if (typeof window === 'undefined') return 'home';
  const raw = window.location.hash.replace(/^#/, '') as View;
  return HASH_VIEWS.has(raw) ? raw : 'home';
}

export default function App() {
  const [view, setView] = useState<View>(readInitialView);
  const [engineOnline, setEngineOnline] = useState<boolean | null>(null);
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('sg-theme');
      if (saved === 'dark' || saved === 'light') return saved;
    }
    return 'light';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
    localStorage.setItem('sg-theme', theme);
  }, [theme]);

  useEffect(() => {
    const onHashChange = () => setView(readInitialView());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const poll = () => {
      checkHealth()
        .then((data) => {
          if (!cancelled) {
            setEngineOnline(true);
            setHealth(data);
          }
        })
        .catch(() => {
          if (!cancelled) setEngineOnline(false);
        });
    };
    poll();
    const interval = setInterval(poll, 30000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, []);

  function navigateTo(next: View) {
    setView(next);
    if (typeof window !== 'undefined') {
      const nextHash = next === 'home' ? '' : `#${next}`;
      if (nextHash) window.history.replaceState(null, '', nextHash);
      else window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <div className="min-h-screen bg-ink-950 text-ink-100">
      {/* Unified Single Minimal Sticky Header */}
      <header className="sticky top-0 z-40 border-b border-ink-800 bg-ink-950/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
          <button
            type="button"
            onClick={() => navigateTo('home')}
            className="flex items-center gap-2.5 text-left"
            aria-label="SentinelGuard home"
          >
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-ink-100 text-ink-950">
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.9">
                <path d="M12 3l7 3v5.5c0 4.4-3 8.2-7 9.5-4-1.3-7-5.1-7-9.5V6l7-3z" strokeLinejoin="round" />
                <path d="M9.2 12.2l1.9 1.9 3.8-4" stroke="#f97316" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            <span className="flex flex-col leading-none">
              <span className="text-[15px] font-semibold tracking-tight text-ink-100">
                SentinelGuard
              </span>
              <span className="mt-0.5 text-[10px] font-medium text-ink-500">
                RTO risk engine
              </span>
            </span>
          </button>

          {/* Primary Nav */}
          <nav className="hidden items-center gap-6 text-[13px] font-medium md:flex" aria-label="Main">
            {view === 'home' ? (
              <a href="#how-it-works" className="text-ink-400 transition-colors hover:text-ink-100">
                How it works
              </a>
            ) : null}
            {NAV.map((item) => {
              const active = view === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTo(item.id)}
                  className={`transition-colors ${
                    active ? 'font-semibold text-[#c2410c] dark:text-[#fb923c]' : 'text-ink-400 hover:text-ink-100'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Right Controls */}
          <div className="flex items-center gap-2.5">
            {view !== 'home' ? (
              <span
                className={`hidden items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-[10.5px] font-medium sm:inline-flex ${
                  engineOnline === null
                    ? 'border-ink-800 bg-ink-900 text-ink-500'
                    : engineOnline
                      ? 'border-[#99f6e4] bg-[#e6f4f1] text-[#0f766e] dark:border-[#2dd4bf]/30 dark:bg-[#2dd4bf]/10 dark:text-[#5eead4]'
                      : 'border-danger-500/25 bg-danger-500/10 text-danger-400'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    engineOnline === null
                      ? 'bg-ink-500'
                      : engineOnline
                        ? 'bg-[#0f766e] dark:bg-[#2dd4bf]'
                        : 'bg-danger-400'
                  }`}
                />
                {engineOnline === null ? 'API checking' : engineOnline ? 'API live' : 'API offline'}
              </span>
            ) : null}

            <button
              type="button"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-ink-700 bg-ink-900 text-ink-300 transition-colors hover:bg-ink-800/50 hover:text-ink-100"
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {view === 'home' ? (
              <button
                type="button"
                onClick={() => navigateTo('demo')}
                className="btn-primary h-9 px-4 text-[13px]"
              >
                Live demo
              </button>
            ) : null}
          </div>
        </div>

        {/* Mobile sub-nav */}
        <div className="flex gap-1 overflow-x-auto border-t border-ink-800 px-4 py-2 md:hidden scrollbar-thin">
          <button
            type="button"
            onClick={() => navigateTo('home')}
            className={`shrink-0 rounded-md px-2.5 py-1 text-xs font-medium ${
              view === 'home' ? 'bg-ink-900 text-ink-100 ring-1 ring-ink-700' : 'text-ink-400'
            }`}
          >
            Home
          </button>
          {NAV.map((item) => {
            const active = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                className={`shrink-0 rounded-md px-2.5 py-1 text-xs font-medium ${
                  active ? 'bg-ink-900 text-[#c2410c] ring-1 ring-ink-700 dark:text-[#fb923c]' : 'text-ink-400'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* Main */}
      {view === 'home' ? (
        <Landing onNavigate={navigateTo} health={health} />
      ) : (
        <main className="mx-auto max-w-6xl px-5 py-9 sm:px-8">
          <div className="border-b border-ink-800 pb-6">
            {view === 'demo' && (
              <>
                <p className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-ink-500">
                  Interactive scorer
                </p>
                <h1 className="font-display mt-1.5 text-[2.2rem] leading-none text-ink-100 sm:text-[2.6rem]">
                  Live Risk Assessment
                </h1>
                <p className="mt-2 text-[14px] text-ink-400">
                  Enter an order or choose a metro, rural, or suspicious preset to score it against
                  the deployed API.
                </p>
              </>
            )}
            {view === 'optimizer' && (
              <>
                <p className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-ink-500">
                  Unit economics
                </p>
                <h1 className="font-display mt-1.5 text-[2.2rem] leading-none text-ink-100 sm:text-[2.6rem]">
                  Cost-Benefit Optimizer
                </h1>
                <p className="mt-2 text-[14px] text-ink-400">
                  Adjust order volume, AOV, and courier costs to model net rupee savings from RTO
                  filtering.
                </p>
              </>
            )}
            {view === 'batch' && (
              <>
                <p className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-ink-500">
                  Stress test
                </p>
                <h1 className="font-display mt-1.5 text-[2.2rem] leading-none text-ink-100 sm:text-[2.6rem]">
                  Batch Simulation
                </h1>
                <p className="mt-2 text-[14px] text-ink-400">
                  Score hundreds of synthetic orders and review aggregate action splits.
                </p>
              </>
            )}
            {view === 'api' && (
              <>
                <p className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-ink-500">
                  Developer reference
                </p>
                <h1 className="font-display mt-1.5 text-[2.2rem] leading-none text-ink-100 sm:text-[2.6rem]">
                  API Sandbox
                </h1>
                <p className="mt-2 text-[14px] text-ink-400">
                  Explore request/response schemas and preview the Razorpay checkout integration.
                </p>
              </>
            )}
          </div>

          <div className="mt-7">
            {view === 'demo' && <LiveDemo />}
            {view === 'optimizer' && <Optimizer />}
            {view === 'batch' && <BatchSim />}
            {view === 'api' && <ApiSandbox />}
          </div>
        </main>
      )}
    </div>
  );
}
