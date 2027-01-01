import { useMemo, useState } from 'react';
import { Play, Download, Layers, PieChart, Gauge, Clock, ShieldCheck, AlertTriangle, ShieldX, AlertCircle, Search, X } from 'lucide-react';
import type { SimulationResult, BatchSummary } from '../types';
import { simulateBatch, computeBatchSummary, generateBatch } from '../api';
import { StatCard, RiskLevelPill, ProgressBar, Toast } from '../components/ui';

type FilterTab = 'all' | 'allowed' | 'review' | 'blocked' | 'rural';

export function BatchSim() {
  const [batchSize, setBatchSize] = useState(50);
  const [results, setResults] = useState<SimulationResult[]>([]);
  const [summary, setSummary] = useState<BatchSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [usedOffline, setUsedOffline] = useState(false);
  const [failedCount, setFailedCount] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const [filterTab, setFilterTab] = useState<FilterTab>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [inspected, setInspected] = useState<SimulationResult | null>(null);

  const filteredResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return results.filter((r) => {
      if (filterTab === 'allowed' && r.assessment.action !== 'ALLOW_COD') return false;
      if (filterTab === 'blocked' && r.assessment.action !== 'BLOCK_COD') return false;
      if (
        filterTab === 'review' &&
        (r.assessment.action === 'ALLOW_COD' || r.assessment.action === 'BLOCK_COD')
      ) {
        return false;
      }
      if (filterTab === 'rural' && r.assessment.address_reason !== 'rural_fallback_applied') {
        return false;
      }
      if (!q) return true;
      return (
        r.assessment.transaction_id.toLowerCase().includes(q) ||
        r.input.pincode.includes(q) ||
        r.input.category.toLowerCase().includes(q) ||
        r.input.delivery_address.toLowerCase().includes(q)
      );
    });
  }, [results, filterTab, searchQuery]);

  async function runBatch() {
    setLoading(true);
    setResults([]);
    setSummary(null);
    setError(null);
    setUsedOffline(false);
    setFailedCount(0);
    try {
      const txns = generateBatch(batchSize);
      const out = await simulateBatch(txns, 6, { allowOfflineFallback: true });
      setResults(out.results);
      setSummary(computeBatchSummary(out.results));
      setUsedOffline(out.usedOfflineFallback);
      setFailedCount(out.failedCount);
      setToast(
        out.usedOfflineFallback
          ? `Scored ${out.results.length} orders in offline sample mode`
          : `Analyzed ${out.results.length} orders`,
      );
      setTimeout(() => setToast(null), 2500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach risk engine');
    } finally {
      setLoading(false);
    }
  }

  function exportCSV() {
    if (!results.length) return;
    const header = 'order_id,cart_value,category,payment_method,risk_score,risk_level,action,processing_ms\n';
    const rows = results.map(r =>
      `${r.assessment.transaction_id},${r.input.cart_value},${r.input.category},${r.input.payment_method_chosen},${r.assessment.final_risk_score},${r.assessment.risk_level},${r.assessment.action},${r.assessment.processing_time_ms}`,
    ).join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sentinelguard_batch.csv';
    a.click();
    URL.revokeObjectURL(url);
    setToast('CSV exported');
    setTimeout(() => setToast(null), 2500);
  }

  const dist = summary ? [
    { label: 'Allowed', value: summary.allowed, color: '#10b981', icon: <ShieldCheck className="w-4 h-4" /> },
    { label: 'Review', value: summary.review, color: '#f59e0b', icon: <AlertTriangle className="w-4 h-4" /> },
    { label: 'Blocked', value: summary.blocked, color: '#ef4444', icon: <ShieldX className="w-4 h-4" /> },
  ] : [];

  return (
    <div className="space-y-6">
      {/* Controls */}
      <div className="card p-6">
        <div className="flex items-center gap-2 mb-5">
          <Layers className="w-5 h-5 text-brand-400" />
          <h3 className="font-semibold">Batch Simulation</h3>
        </div>
        <div className="flex flex-col sm:flex-row items-start sm:items-end gap-4">
          <div className="flex-1 w-full">
            <div className="flex items-center justify-between mb-2">
              <label className="label mb-0">Batch Size</label>
              <span className="text-sm font-mono text-brand-400">{batchSize} txns</span>
            </div>
            <input
              type="range" min={10} max={200} step={10} value={batchSize}
              onChange={e => setBatchSize(Number(e.target.value))}
              className="w-full"
            />
          </div>
          <button className="btn-primary" onClick={runBatch} disabled={loading}>
            {loading ? (
              <><Play className="w-4 h-4 animate-pulse" /> Processing batch…</>
            ) : (
              <><Play className="w-4 h-4" /> Run Batch</>
            )}
          </button>
          {results.length > 0 && (
            <button className="btn-outline" onClick={exportCSV}>
              <Download className="w-4 h-4" /> Export CSV
            </button>
          )}
        </div>
      </div>

      {loading && (
        <div className="card p-8">
          <div className="flex items-center justify-center gap-3 text-ink-400">
            <div className="w-6 h-6 rounded-full border-2 border-ink-700 border-t-brand-500 animate-spin" />
            <span className="text-sm">Processing {batchSize} orders (max 6 concurrent)…</span>
          </div>
        </div>
      )}

      {usedOffline && summary && !loading && (
        <div className="card border-warn-500/35 bg-warn-500/10 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-warn-400">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>
                <strong>Offline sample preview</strong> — the live API was unreachable, so these{' '}
                {summary.total} orders were scored client-side (`offline-sample-v1`).
              </span>
            </div>
            <button
              type="button"
              onClick={runBatch}
              className="font-semibold underline underline-offset-2 hover:opacity-80"
            >
              Retry live API
            </button>
          </div>
        </div>
      )}

      {!usedOffline && failedCount > 0 && summary && !loading && (
        <div className="card border-warn-500/35 bg-warn-500/10 p-3.5 text-xs text-warn-400">
          Completed {summary.total} orders; {failedCount} individual request(s) failed and were skipped.
        </div>
      )}

      {error && !loading && (
        <div className="card p-8">
          <div className="flex flex-col items-center text-center">
            <div className="w-12 h-12 rounded-full bg-danger-500/10 flex items-center justify-center mb-3">
              <AlertCircle className="w-6 h-6 text-danger-400" />
            </div>
            <p className="text-sm font-medium text-danger-400 mb-1">Unable to reach risk engine</p>
            <p className="text-xs text-ink-500 max-w-sm mb-4">{error}</p>
            <button className="btn-outline" onClick={runBatch}>Retry</button>
          </div>
        </div>
      )}

      {summary && !loading && (
        <>
          {/* Stats grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatCard label="Total Processed" value={summary.total} icon={<Layers className="w-4 h-4" />} />
            <StatCard label="Avg Risk Score" value={summary.avg_score} icon={<Gauge className="w-4 h-4" />} accent="warn" />
            <StatCard label="Avg Latency" value={`${summary.avg_processing_time}ms`} icon={<Clock className="w-4 h-4" />} accent="accent" />
            <StatCard label="High-Risk Flagged" value={summary.high_risk_count} icon={<ShieldX className="w-4 h-4" />} accent="danger" />
          </div>

          {/* Distribution + Donut */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="card p-6">
              <div className="flex items-center gap-2 mb-5">
                <PieChart className="w-5 h-5 text-brand-400" />
                <h3 className="font-semibold">Decision Distribution</h3>
              </div>
              <DonutChart segments={dist} total={summary.total} />
              <div className="space-y-2 mt-5">
                {dist.map(d => (
                  <div key={d.label} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: d.color }} />
                      <span className="text-sm text-ink-300">{d.label}</span>
                    </div>
                    <span className="text-sm font-mono text-ink-400">
                      {d.value} ({((d.value / summary.total) * 100).toFixed(1)}%)
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Score histogram */}
            <div className="card p-6 lg:col-span-2">
              <h3 className="font-semibold mb-5">Risk Score Distribution</h3>
              <Histogram results={results} />
            </div>
          </div>

          {/* Results table */}
          <div className="card overflow-hidden">
            <div className="flex flex-col gap-3 border-b border-ink-800 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="font-semibold text-sm">Transaction Log</h3>
                <p className="text-[11.5px] text-ink-500">
                  Showing {filteredResults.length} of {results.length} orders · click any row to inspect signals
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex flex-wrap gap-1">
                  {(
                    [
                      { id: 'all', label: 'All' },
                      { id: 'allowed', label: 'Allowed' },
                      { id: 'review', label: 'Review' },
                      { id: 'blocked', label: 'Blocked' },
                      { id: 'rural', label: 'Rural fallback' },
                    ] as { id: FilterTab; label: string }[]
                  ).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setFilterTab(t.id)}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                        filterTab === t.id
                          ? 'bg-[#0f766e] text-white dark:bg-[#2dd4bf] dark:text-[#0d1117]'
                          : 'bg-ink-800 text-ink-400 hover:text-ink-200'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-500" />
                  <input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Order ID, PIN, category…"
                    aria-label="Filter batch orders"
                    className="h-8 w-44 rounded-md border border-ink-700 bg-ink-900 pl-8 pr-2 text-xs text-ink-100 placeholder:text-ink-500 focus:border-[#c2410c] focus:outline-none"
                  />
                </div>
              </div>
            </div>
            <div className="max-h-96 overflow-y-auto scrollbar-thin">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-ink-900/95 backdrop-blur-sm">
                  <tr className="text-left text-xs text-ink-500 uppercase tracking-wider">
                    <th className="px-4 py-3 font-medium">Order ID</th>
                    <th className="px-4 py-3 font-medium">PIN</th>
                    <th className="px-4 py-3 font-medium">Cart Value</th>
                    <th className="px-4 py-3 font-medium">Category</th>
                    <th className="px-4 py-3 font-medium">Score</th>
                    <th className="px-4 py-3 font-medium">Level</th>
                    <th className="px-4 py-3 font-medium">Action</th>
                    <th className="px-4 py-3 font-medium">Latency</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-800/60">
                  {filteredResults.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-4 py-8 text-center text-xs text-ink-500">
                        No batch orders match your current filter.
                      </td>
                    </tr>
                  ) : (
                    filteredResults.map((r) => (
                      <tr
                        key={r.assessment.transaction_id}
                        onClick={() => setInspected(r)}
                        className="cursor-pointer hover:bg-ink-800/40 transition-colors"
                      >
                        <td className="px-4 py-3 font-mono text-xs text-ink-400">{r.assessment.transaction_id}</td>
                        <td className="px-4 py-3 font-mono text-xs text-ink-400">{r.input.pincode}</td>
                        <td className="px-4 py-3 tabular-nums">₹{r.input.cart_value.toLocaleString('en-IN')}</td>
                        <td className="px-4 py-3 capitalize text-xs">{r.input.category}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <span className="font-mono tabular-nums w-8">{r.assessment.final_risk_score}</span>
                            <div className="w-16">
                              <ProgressBar
                                value={r.assessment.final_risk_score}
                                color={r.assessment.final_risk_score >= 75 ? '#ef4444' : r.assessment.final_risk_score >= 55 ? '#f59e0b' : r.assessment.final_risk_score >= 35 ? '#fbbf24' : '#10b981'}
                              />
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3"><RiskLevelPill level={r.assessment.risk_level} /></td>
                        <td className="px-4 py-3">
                          <span className={`text-xs font-medium ${
                            r.assessment.action === 'ALLOW_COD' ? 'text-brand-400'
                            : r.assessment.action === 'BLOCK_COD' ? 'text-danger-400'
                            : 'text-warn-400'
                          }`}>
                            {r.assessment.action}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-ink-500">{r.assessment.processing_time_ms}ms</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {inspected && (
            <div
              className="fixed inset-0 z-50 flex items-center justify-center bg-[#141619]/55 p-4 backdrop-blur-[2px]"
              onClick={() => setInspected(null)}
              role="dialog"
              aria-modal="true"
            >
              <div
                className="sg-sheet w-full max-w-md rounded-xl p-6"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-start justify-between gap-3 border-b border-ink-800 pb-4">
                  <div>
                    <p className="font-mono text-[11px] uppercase tracking-wider text-ink-500">
                      {inspected.assessment.transaction_id} · PIN {inspected.input.pincode}
                    </p>
                    <h4 className="mt-1 text-base font-semibold text-ink-100 capitalize">
                      {inspected.input.category} · ₹{inspected.input.cart_value.toLocaleString('en-IN')}
                    </h4>
                  </div>
                  <button
                    type="button"
                    onClick={() => setInspected(null)}
                    className="rounded p-1 text-ink-400 hover:bg-ink-800 hover:text-ink-100"
                    aria-label="Close order details"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <div className="mt-4 space-y-3 text-xs">
                  <div className="flex items-center justify-between">
                    <RiskLevelPill level={inspected.assessment.risk_level} />
                    <span className="font-mono text-sm font-semibold text-ink-100">
                      Score {inspected.assessment.final_risk_score}/100
                    </span>
                  </div>
                  <div className="rounded-lg border border-ink-800 bg-ink-950/60 p-3">
                    <p className="font-mono text-[10px] uppercase tracking-wider text-ink-500">Address</p>
                    <p className="mt-1 text-ink-200 leading-relaxed">{inspected.input.delivery_address}</p>
                    <p className="mt-2 font-mono text-[11px] text-brand-400">
                      reason: {inspected.assessment.address_reason}
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-2 font-mono text-[11px]">
                    <div className="rounded border border-ink-800 p-2">
                      ML Risk: <strong>{inspected.assessment.ml_risk_score}</strong>
                    </div>
                    <div className="rounded border border-ink-800 p-2">
                      Address Score: <strong>{inspected.assessment.address_score}</strong>
                    </div>
                    <div className="rounded border border-ink-800 p-2">
                      House #: <strong>{inspected.assessment.address_signals.house_number ? 'yes' : 'no'}</strong>
                    </div>
                    <div className="rounded border border-ink-800 p-2">
                      Landmark: <strong>{inspected.assessment.address_signals.landmark ? 'yes' : 'no'}</strong>
                    </div>
                  </div>
                  <p className="text-ink-400 leading-relaxed">{inspected.assessment.message}</p>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {!summary && !loading && !error && (
        <div className="card p-16">
          <div className="flex flex-col items-center text-center">
            <div className="w-16 h-16 rounded-full bg-ink-800 flex items-center justify-center mb-4">
              <Layers className="w-8 h-8 text-ink-500" />
            </div>
            <p className="text-sm text-ink-500">Run a batch to see aggregate analytics and order-level results</p>
          </div>
        </div>
      )}

      {toast && <Toast message={toast} type="success" />}
    </div>
  );
}

/* --- Donut Chart --- */
function DonutChart({ segments, total }: { segments: { label: string; value: number; color: string }[]; total: number }) {
  const r = 60;
  const circ = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div className="relative flex items-center justify-center">
      <svg width="160" height="160" className="-rotate-90">
        <circle cx="80" cy="80" r={r} fill="none" strokeWidth="16" style={{ stroke: 'rgb(var(--ink-800))' }} />
        {segments.map((s, i) => {
          const len = (s.value / total) * circ;
          const el = (
            <circle
              key={i}
              cx="80" cy="80" r={r} fill="none" stroke={s.color} strokeWidth="16"
              strokeDasharray={`${len} ${circ - len}`}
              strokeDashoffset={-offset}
              style={{ transition: 'stroke-dasharray 0.7s ease, stroke-dashoffset 0.7s ease' }}
            />
          );
          offset += len;
          return el;
        })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl font-bold tabular-nums">{total}</span>
        <span className="text-xs text-ink-500">total</span>
      </div>
    </div>
  );
}

/* --- Histogram --- */
function Histogram({ results }: { results: SimulationResult[] }) {
  const bins = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
  const counts = bins.slice(0, -1).map((lo, i) => {
    const hi = bins[i + 1];
    return results.filter(r => r.assessment.final_risk_score >= lo && r.assessment.final_risk_score < hi).length;
  });
  const maxCount = Math.max(...counts, 1);
  const colors = ['#10b981', '#10b981', '#10b981', '#34d399', '#fbbf24', '#fbbf24', '#f59e0b', '#f87171', '#ef4444', '#ef4444'];
  return (
    <div className="flex items-end gap-1.5 h-48">
      {counts.map((c, i) => (
        <div key={i} className="flex-1 flex flex-col items-center gap-1.5 group">
          <span className="text-xs font-mono text-ink-500 opacity-0 group-hover:opacity-100 transition-opacity">{c}</span>
          <div
            className="w-full rounded-t-md transition-all duration-500 ease-out hover:opacity-80"
            style={{
              height: `${(c / maxCount) * 100}%`,
              minHeight: c > 0 ? '4px' : '0',
              backgroundColor: colors[i],
            }}
          />
          <span className="text-[10px] text-ink-600">{bins[i]}</span>
        </div>
      ))}
    </div>
  );
}
