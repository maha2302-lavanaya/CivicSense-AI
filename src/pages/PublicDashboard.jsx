import { useEffect, useState, useCallback } from 'react';
import {
  FileText,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Percent,
  MapPin,
  Lock,
  RotateCcw,
} from 'lucide-react';
import AppShell from '../components/layout/AppShell.jsx';
import KpiCard from '../components/ui/KpiCard.jsx';
import IndiaMap from '../components/map/IndiaMap.jsx';
import AiInsightsPanel from '../components/ai/AiInsightsPanel.jsx';
import { StatusBadge, PriorityBadge, CategoryChip } from '../components/ui/Badge.jsx';
import { KpiSkeletonGrid, ChartSkeleton } from '../components/ui/LoadingSkeleton.jsx';
import {
  MonthlyTrendChart,
  CategoryBarChart,
  StatusDonutChart,
  PriorityChart,
} from '../components/charts/AnalyticsCharts.jsx';
import { api } from '../api/client.js';
import { CATEGORIES } from '../utils/constants.js';
import { formatDate, formatHours } from '../utils/format.js';

export default function PublicDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [stateFilter, setStateFilter] = useState('All');
  const [cityFilter, setCityFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [daysFilter, setDaysFilter] = useState('All');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getPublicAnalytics({
        state: stateFilter,
        city: cityFilter,
        category: categoryFilter,
        days: daysFilter === 'All' ? '' : daysFilter,
      });
      setData(res);
    } catch (err) {
      setError(err.message || 'Unable to load public statistics.');
    } finally {
      setLoading(false);
    }
  }, [stateFilter, cityFilter, categoryFilter, daysFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const resetFilters = () => {
    setStateFilter('All');
    setCityFilter('All');
    setCategoryFilter('All');
    setDaysFilter('All');
  };

  const kpis = data?.kpis;
  const states = data?.filtersAvailable?.states || [];

  return (
    <AppShell
      title="Public Civic Dashboard"
      subtitle="Aggregated, privacy-safe infrastructure issue statistics across India"
    >
      <div className="space-y-6">
        {/* Privacy Transparency Banner */}
        <div className="rounded-2xl border border-emerald-400/25 bg-emerald-500/[0.06] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs text-emerald-100">
            <Lock className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>
              <strong>Open Civic Transparency:</strong> All statistics below are strictly aggregated.
              Private citizen names, emails, phones, and exact street addresses are never exposed.
            </span>
          </div>
          <span className="text-[11px] font-mono text-emerald-300/90">
            Live SQLite Aggregation
          </span>
        </div>

        {/* Filter Bar */}
        <div className="cs-card p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
          <div>
            <label className="cs-label">State / UT</label>
            <select
              value={stateFilter}
              onChange={(e) => {
                setStateFilter(e.target.value);
                setCityFilter('All');
              }}
              className="cs-select"
            >
              <option value="All">All States</option>
              {states.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="cs-label">Category</label>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="cs-select"
            >
              <option value="All">All Categories</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="cs-label">Timeframe</label>
            <select
              value={daysFilter}
              onChange={(e) => setDaysFilter(e.target.value)}
              className="cs-select"
            >
              <option value="All">Last 6 Months</option>
              <option value="30">Last 30 Days</option>
              <option value="90">Last 90 Days</option>
            </select>
          </div>
          <div>
            <label className="cs-label">Selected City</label>
            <div className="cs-input flex items-center text-slate-300">
              {cityFilter === 'All' ? 'All India' : cityFilter}
            </div>
          </div>
          <button onClick={resetFilters} className="cs-btn-secondary py-2.5 text-xs">
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Filters
          </button>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-400/30 bg-rose-500/10 p-4 text-sm text-rose-200">
            {error}
          </div>
        )}

        {/* KPI Grid */}
        {loading && !data ? (
          <KpiSkeletonGrid count={6} />
        ) : kpis ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
            <KpiCard
              label="Total Reports"
              value={kpis.total}
              subtext={`${kpis.citiesCovered} cities monitored`}
              icon={FileText}
              accent="teal"
            />
            <KpiCard
              label="Resolved"
              value={kpis.resolved}
              subtext="Verified closures"
              icon={CheckCircle2}
              accent="emerald"
            />
            <KpiCard
              label="Active / Open"
              value={kpis.open}
              subtext={`${kpis.inProgress} in progress`}
              icon={Clock}
              accent="amber"
            />
            <KpiCard
              label="Critical Open"
              value={kpis.criticalOpen}
              subtext="High-risk hazards"
              icon={AlertTriangle}
              accent="rose"
            />
            <KpiCard
              label="Resolution Rate"
              value={`${kpis.resolutionRate}%`}
              subtext="Target benchmark 65%"
              icon={Percent}
              accent="sky"
            />
            <KpiCard
              label="Avg Turnaround"
              value={formatHours(kpis.avgResolutionHours)}
              subtext={`${kpis.statesCovered} states covered`}
              icon={MapPin}
              accent="indigo"
            />
          </div>
        ) : null}

        {/* Trend + India Map Row */}
        {loading && !data ? (
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
            <div className="xl:col-span-7"><ChartSkeleton height="h-[420px]" /></div>
            <div className="xl:col-span-5"><ChartSkeleton height="h-[420px]" /></div>
          </div>
        ) : data ? (
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
            <div className="xl:col-span-7 cs-card p-5 space-y-4">
              <div>
                <h2 className="text-base font-bold text-white">Complaint vs. Resolution Trends</h2>
                <p className="text-xs text-slate-400">6-month inflow and municipal closure trajectory</p>
              </div>
              <MonthlyTrendChart data={data.monthlyTrends} />
              <div className="grid grid-cols-3 gap-3 pt-2 border-t border-slate-800/70 text-xs">
                <div>
                  <p className="text-slate-400">Pending Triage</p>
                  <p className="font-mono text-lg font-bold text-sky-300">{kpis.pending}</p>
                </div>
                <div>
                  <p className="text-slate-400">In Progress</p>
                  <p className="font-mono text-lg font-bold text-amber-300">{kpis.inProgress}</p>
                </div>
                <div>
                  <p className="text-slate-400">Duplicates Linked</p>
                  <p className="font-mono text-lg font-bold text-teal-300">{kpis.potentialDuplicates}</p>
                </div>
              </div>
            </div>

            <div className="xl:col-span-5 cs-card p-5 space-y-3">
              <div>
                <h2 className="text-base font-bold text-white">Interactive India Hotspot Map</h2>
                <p className="text-xs text-slate-400">Click any city node to filter dashboard metrics</p>
              </div>
              <IndiaMap
                cities={data.byCity}
                selectedCity={cityFilter}
                onSelectCity={setCityFilter}
                heightClass="h-[370px]"
              />
            </div>
          </div>
        ) : null}

        {/* Category + Status + Priority Row */}
        {data && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-5 cs-card p-5 space-y-3">
              <div>
                <h2 className="text-base font-bold text-white">Complaints by Category</h2>
                <p className="text-xs text-slate-400">Resolved vs open count (click bar to filter)</p>
              </div>
              <CategoryBarChart
                data={data.byCategory}
                onSelectCategory={(cat) => setCategoryFilter(cat === categoryFilter ? 'All' : cat)}
              />
            </div>

            <div className="lg:col-span-4 cs-card p-5 space-y-3">
              <div>
                <h2 className="text-base font-bold text-white">Status Distribution</h2>
                <p className="text-xs text-slate-400">Live municipal resolution pipeline</p>
              </div>
              <StatusDonutChart data={data.statusBreakdown} />
            </div>

            <div className="lg:col-span-3 cs-card p-5 space-y-3">
              <div>
                <h2 className="text-base font-bold text-white">Priority Mix</h2>
                <p className="text-xs text-slate-400">AI severity classification</p>
              </div>
              <PriorityChart data={data.priorityBreakdown} />
            </div>
          </div>
        )}

        {/* AI Insights */}
        <AiInsightsPanel
          filters={{
            state: stateFilter,
            city: cityFilter,
            category: categoryFilter,
            days: daysFilter === 'All' ? '' : daysFilter,
          }}
        />

        {/* State Leaderboard + Anonymized Recent Highlights */}
        {data && (
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
            <div className="xl:col-span-5 cs-card p-5 space-y-4">
              <div>
                <h2 className="text-base font-bold text-white">State-Level Performance</h2>
                <p className="text-xs text-slate-400">Top states by volume and resolution rate</p>
              </div>
              <div className="space-y-3 max-h-[360px] overflow-y-auto pr-1">
                {data.byState.slice(0, 10).map((s) => (
                  <div key={s.state} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <button
                        onClick={() => setStateFilter(s.state === stateFilter ? 'All' : s.state)}
                        className="font-semibold text-slate-200 hover:text-teal-300 transition-colors"
                      >
                        {s.state}
                      </button>
                      <span className="font-mono text-slate-400">
                        <strong className="text-white">{s.resolved}</strong>/{s.total} ·{' '}
                        <span className="text-emerald-300">{s.resolutionRate}%</span>
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-navy-950 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-teal-500 to-emerald-400 transition-all duration-500"
                        style={{ width: `${s.resolutionRate}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="xl:col-span-7 cs-card p-5 space-y-4">
              <div>
                <h2 className="text-base font-bold text-white">Recent Civic Activity (Anonymized)</h2>
                <p className="text-xs text-slate-400">Latest public infrastructure updates with PII stripped</p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400 uppercase tracking-wider text-[10px]">
                      <th className="py-2.5 pr-3">Ticket</th>
                      <th className="py-2.5 pr-3">Category</th>
                      <th className="py-2.5 pr-3">Location</th>
                      <th className="py-2.5 pr-3">Priority</th>
                      <th className="py-2.5 pr-3">Status</th>
                      <th className="py-2.5 text-right">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {data.publicHighlights.map((row) => (
                      <tr key={row.ticketCode} className="hover:bg-navy-800/40 transition-colors">
                        <td className="py-3 pr-3 font-mono font-semibold text-teal-300 whitespace-nowrap">
                          {row.ticketCode}
                        </td>
                        <td className="py-3 pr-3">
                          <CategoryChip category={row.category} />
                        </td>
                        <td className="py-3 pr-3 text-slate-300 whitespace-nowrap">
                          {row.city}, <span className="text-slate-500">{row.state}</span>
                        </td>
                        <td className="py-3 pr-3">
                          <PriorityBadge priority={row.priority} />
                        </td>
                        <td className="py-3 pr-3">
                          <StatusBadge status={row.status} />
                        </td>
                        <td className="py-3 text-right text-slate-400 whitespace-nowrap">
                          {formatDate(row.createdAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
