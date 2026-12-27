import { useEffect, useState, useCallback } from 'react';
import {
  FileText,
  CheckCircle2,
  Clock,
  Percent,
  AlertTriangle,
  CopyCheck,
  RotateCcw,
} from 'lucide-react';
import AppShell from '../components/layout/AppShell.jsx';
import KpiCard from '../components/ui/KpiCard.jsx';
import IndiaMap from '../components/map/IndiaMap.jsx';
import AiInsightsPanel from '../components/ai/AiInsightsPanel.jsx';
import { KpiSkeletonGrid, ChartSkeleton } from '../components/ui/LoadingSkeleton.jsx';
import {
  MonthlyTrendChart,
  CategoryBarChart,
  StatusDonutChart,
  PriorityChart,
  DepartmentSlaChart,
} from '../components/charts/AnalyticsCharts.jsx';
import { api } from '../api/client.js';
import { CATEGORIES } from '../utils/constants.js';
import { formatHours } from '../utils/format.js';

export default function AdminAnalyticsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [stateFilter, setStateFilter] = useState('All');
  const [cityFilter, setCityFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [daysFilter, setDaysFilter] = useState('All');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getAdminAnalytics({
        state: stateFilter,
        city: cityFilter,
        category: categoryFilter,
        days: daysFilter === 'All' ? '' : daysFilter,
      });
      setData(res);
    } finally {
      setLoading(false);
    }
  }, [stateFilter, cityFilter, categoryFilter, daysFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const kpis = data?.kpis;
  const states = data?.filtersAvailable?.states || [];

  return (
    <AppShell
      title="AI Analytics & Department SLA"
      subtitle="Comprehensive geographic, category, trend & operational performance intelligence"
    >
      <div className="space-y-6">
        {/* Filter Controls */}
        <div className="cs-card p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
          <div>
            <label className="cs-label">State</label>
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
                <option key={s} value={s}>{s}</option>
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
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="cs-label">Window</label>
            <select value={daysFilter} onChange={(e) => setDaysFilter(e.target.value)} className="cs-select">
              <option value="All">Last 6 Months</option>
              <option value="30">Last 30 Days</option>
              <option value="90">Last 90 Days</option>
            </select>
          </div>
          <div>
            <label className="cs-label">City Focus</label>
            <div className="cs-input text-slate-300">{cityFilter === 'All' ? 'All India' : cityFilter}</div>
          </div>
          <button
            onClick={() => {
              setStateFilter('All');
              setCityFilter('All');
              setCategoryFilter('All');
              setDaysFilter('All');
            }}
            className="cs-btn-secondary py-2.5 text-xs"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>

        {loading && !data ? (
          <KpiSkeletonGrid count={6} />
        ) : kpis ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
            <KpiCard label="Total" value={kpis.total} subtext={`${kpis.citiesCovered} cities`} icon={FileText} accent="teal" />
            <KpiCard label="Resolved" value={kpis.resolved} subtext="Closed tickets" icon={CheckCircle2} accent="emerald" />
            <KpiCard label="Open" value={kpis.open} subtext={`${kpis.inProgress} active`} icon={Clock} accent="amber" />
            <KpiCard label="Critical Open" value={kpis.criticalOpen} subtext="Urgent risk" icon={AlertTriangle} accent="rose" />
            <KpiCard label="Resolution Rate" value={`${kpis.resolutionRate}%`} subtext={`Avg ${formatHours(kpis.avgResolutionHours)}`} icon={Percent} accent="sky" />
            <KpiCard label="Duplicates Linked" value={kpis.potentialDuplicates} subtext="Saved dispatches" icon={CopyCheck} accent="indigo" />
          </div>
        ) : null}

        <AiInsightsPanel
          filters={{
            state: stateFilter,
            city: cityFilter,
            category: categoryFilter,
            days: daysFilter === 'All' ? '' : daysFilter,
          }}
        />

        {loading && !data ? (
          <ChartSkeleton height="h-[360px]" />
        ) : data ? (
          <>
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
              <div className="xl:col-span-6 cs-card p-5 space-y-3">
                <div>
                  <h2 className="text-base font-bold text-white">Department Resolution Rate (%)</h2>
                  <p className="text-xs text-slate-400">Benchmark municipal closure velocity across departments</p>
                </div>
                <DepartmentSlaChart data={data.byDepartment} />
              </div>

              <div className="xl:col-span-6 cs-card p-5 space-y-3">
                <div>
                  <h2 className="text-base font-bold text-white">Interactive India Issue Map</h2>
                  <p className="text-xs text-slate-400">Click city bubbles to cross-filter analytics</p>
                </div>
                <IndiaMap
                  cities={data.byCity}
                  selectedCity={cityFilter}
                  onSelectCity={setCityFilter}
                  heightClass="h-[310px]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-6 cs-card p-5 space-y-3">
                <h2 className="text-base font-bold text-white">Monthly Trend Trajectory</h2>
                <MonthlyTrendChart data={data.monthlyTrends} />
              </div>
              <div className="lg:col-span-6 cs-card p-5 space-y-3">
                <h2 className="text-base font-bold text-white">Category Volume (Resolved vs Open)</h2>
                <CategoryBarChart
                  data={data.byCategory}
                  onSelectCategory={(cat) => setCategoryFilter(cat === categoryFilter ? 'All' : cat)}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-4 cs-card p-5 space-y-3">
                <h2 className="text-base font-bold text-white">Status Distribution</h2>
                <StatusDonutChart data={data.statusBreakdown} />
              </div>
              <div className="lg:col-span-4 cs-card p-5 space-y-3">
                <h2 className="text-base font-bold text-white">Priority Distribution</h2>
                <PriorityChart data={data.priorityBreakdown} />
              </div>
              <div className="lg:col-span-4 cs-card p-5 space-y-3">
                <h2 className="text-base font-bold text-white">Department SLA Table</h2>
                <div className="overflow-y-auto max-h-[270px] divide-y divide-slate-800/60 text-xs">
                  {data.byDepartment.map((d) => (
                    <div key={d.id} className="py-2.5 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-100 truncate">{d.name}</p>
                        <p className="text-[11px] text-slate-400">
                          {d.resolved}/{d.total} closed · SLA {d.slaHours}h
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className={`font-mono font-bold ${d.resolutionRate >= 60 ? 'text-emerald-300' : d.resolutionRate >= 40 ? 'text-amber-300' : 'text-rose-300'}`}>
                          {d.resolutionRate}%
                        </p>
                        <p className="text-[10px] text-slate-500">Avg {formatHours(d.avgHours)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </>
        ) : null}
      </div>
    </AppShell>
  );
}
