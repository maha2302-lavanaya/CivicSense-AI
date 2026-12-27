import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Percent,
  Users,
  ArrowRight,
  CopyCheck,
} from 'lucide-react';
import AppShell from '../components/layout/AppShell.jsx';
import KpiCard from '../components/ui/KpiCard.jsx';
import IndiaMap from '../components/map/IndiaMap.jsx';
import AiInsightsPanel from '../components/ai/AiInsightsPanel.jsx';
import ComplaintDetailDrawer from '../components/complaints/ComplaintDetailDrawer.jsx';
import { StatusBadge, PriorityBadge } from '../components/ui/Badge.jsx';
import { KpiSkeletonGrid, ChartSkeleton } from '../components/ui/LoadingSkeleton.jsx';
import {
  MonthlyTrendChart,
  StatusDonutChart,
} from '../components/charts/AnalyticsCharts.jsx';
import { api } from '../api/client.js';
import { formatRelativeTime, formatHours } from '../utils/format.js';

export default function AdminDashboard() {
  const [analytics, setAnalytics] = useState(null);
  const [criticalQueue, setCriticalQueue] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [anRes, critRes, deptRes] = await Promise.all([
        api.getAdminAnalytics(),
        api.listComplaints({ priority: 'Critical', sort: 'newest', limit: 6 }),
        api.getDepartments(),
      ]);
      setAnalytics(anRes);
      setCriticalQueue(critRes.items || []);
      setDepartments(deptRes.departments || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const k = analytics?.kpis;

  return (
    <AppShell
      title="Administrator Command Center"
      subtitle="India-wide civic issue triage, SLA monitoring & AI intelligence"
      headerAction={
        <Link to="/admin/complaints" className="cs-btn-primary text-xs py-2 px-3.5">
          Manage Queue
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      }
    >
      <div className="space-y-6">
        {loading && !analytics ? (
          <KpiSkeletonGrid count={6} />
        ) : k ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
            <KpiCard
              label="Total Reports"
              value={k.total}
              subtext={`${k.thisMonth} this month`}
              icon={FileText}
              accent="teal"
              delta={k.thisMonth - k.lastMonth}
              deltaLabel="MoM"
            />
            <KpiCard
              label="Resolved"
              value={k.resolved}
              subtext={`Avg ${formatHours(k.avgResolutionHours)}`}
              icon={CheckCircle2}
              accent="emerald"
            />
            <KpiCard
              label="Open Queue"
              value={k.open}
              subtext={`${k.pending} unreviewed`}
              icon={Clock}
              accent="amber"
            />
            <KpiCard
              label="Critical Open"
              value={k.criticalOpen}
              subtext={`${k.highOpen} high open`}
              icon={AlertTriangle}
              accent="rose"
            />
            <KpiCard
              label="Resolution Rate"
              value={`${k.resolutionRate}%`}
              subtext="SLA target: 65%"
              icon={Percent}
              accent="sky"
            />
            <KpiCard
              label="Citizens"
              value={analytics?.meta?.registeredCitizens || 0}
              subtext={`${k.potentialDuplicates} dup. linked`}
              icon={Users}
              accent="indigo"
            />
          </div>
        ) : null}

        {loading && !analytics ? (
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
            <div className="xl:col-span-7"><ChartSkeleton height="h-[370px]" /></div>
            <div className="xl:col-span-5"><ChartSkeleton height="h-[370px]" /></div>
          </div>
        ) : analytics ? (
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
            <div className="xl:col-span-7 cs-card p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-white">6-Month Volume vs Resolution</h2>
                  <p className="text-xs text-slate-400">Real-time inflow and closure performance</p>
                </div>
                <Link to="/admin/analytics" className="text-xs font-semibold text-teal-300 hover:underline">
                  Deep Analytics →
                </Link>
              </div>
              <MonthlyTrendChart data={analytics.monthlyTrends} />
            </div>

            <div className="xl:col-span-5 cs-card p-5 space-y-3">
              <div>
                <h2 className="text-base font-bold text-white">Pipeline Breakdown</h2>
                <p className="text-xs text-slate-400">Active complaints by workflow stage</p>
              </div>
              <StatusDonutChart data={analytics.statusBreakdown} />
            </div>
          </div>
        ) : null}

        {/* Critical Escalations + Hotspot Map */}
        {analytics && (
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
            <div className="xl:col-span-7 cs-card p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-white flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-rose-400" />
                    Critical Priority Queue
                  </h2>
                  <p className="text-xs text-slate-400">Click any ticket to assign department or update status</p>
                </div>
                <Link
                  to="/admin/complaints?priority=Critical"
                  className="text-xs font-semibold text-teal-300 hover:underline"
                >
                  View All
                </Link>
              </div>

              <div className="space-y-2.5">
                {criticalQueue.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => setSelectedId(c.id)}
                    className="w-full text-left rounded-xl border border-rose-400/20 bg-navy-900/75 hover:border-teal-400/40 hover:bg-navy-800/80 p-3.5 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-teal-300">{c.ticketCode}</span>
                        <PriorityBadge priority={c.priority} score={c.aiPriorityScore} />
                        <StatusBadge status={c.status} />
                        {c.duplicateTicketCode && (
                          <span className="inline-flex items-center gap-1 text-[10px] text-amber-300">
                            <CopyCheck className="w-3 h-3" /> Dup
                          </span>
                        )}
                      </div>
                      <p className="text-sm font-semibold text-white truncate">{c.title}</p>
                      <p className="text-[11px] text-slate-400">
                        {c.city}, {c.state} · {c.departmentName || 'Unassigned'} · {formatRelativeTime(c.createdAt)}
                      </p>
                    </div>
                    <span className="text-xs font-semibold text-teal-300 shrink-0">
                      Triage →
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="xl:col-span-5 cs-card p-5 space-y-3">
              <div>
                <h2 className="text-base font-bold text-white">National Hotspot Map</h2>
                <p className="text-xs text-slate-400">Severity-coded density across Indian hubs</p>
              </div>
              <IndiaMap cities={analytics.byCity} heightClass="h-[380px]" />
            </div>
          </div>
        )}

        <AiInsightsPanel />
      </div>

      <ComplaintDetailDrawer
        complaintId={selectedId}
        departments={departments}
        onClose={() => setSelectedId(null)}
        onUpdated={load}
      />
    </AppShell>
  );
}
