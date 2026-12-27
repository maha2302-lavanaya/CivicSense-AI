import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  FilePlus2,
  ClipboardList,
  CheckCircle2,
  Clock,
  AlertTriangle,
  ArrowRight,
  MapPin,
  Image as ImageIcon,
} from 'lucide-react';
import AppShell from '../components/layout/AppShell.jsx';
import KpiCard from '../components/ui/KpiCard.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import { StatusBadge, PriorityBadge, CategoryChip } from '../components/ui/Badge.jsx';
import { KpiSkeletonGrid, TableSkeleton } from '../components/ui/LoadingSkeleton.jsx';
import ComplaintDetailDrawer from '../components/complaints/ComplaintDetailDrawer.jsx';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { formatRelativeTime } from '../utils/format.js';

export default function CitizenDashboard() {
  const { user } = useAuth();
  const [summary, setSummary] = useState(null);
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [sumRes, listRes] = await Promise.all([
        api.getCitizenAnalytics(),
        api.listComplaints({ limit: 8, sort: 'updated' }),
      ]);
      setSummary(sumRes);
      setComplaints(listRes.items || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const k = summary?.kpis;

  return (
    <AppShell
      title={`Welcome, ${user?.fullName?.split(' ')[0] || 'Citizen'}`}
      subtitle="Track your reported civic issues and municipal progress updates"
      headerAction={
        <Link to="/citizen/submit" className="cs-btn-primary text-xs py-2 px-3.5">
          <FilePlus2 className="w-3.5 h-3.5" />
          Report Issue
        </Link>
      }
    >
      <div className="space-y-6">
        {/* KPI Row */}
        {loading && !summary ? (
          <KpiSkeletonGrid count={4} />
        ) : k ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <KpiCard
              label="My Reports"
              value={k.total}
              subtext="Total complaints filed"
              icon={ClipboardList}
              accent="teal"
            />
            <KpiCard
              label="Resolved"
              value={k.resolved}
              subtext={`${k.resolutionRate}% closure rate`}
              icon={CheckCircle2}
              accent="emerald"
            />
            <KpiCard
              label="In Progress"
              value={k.inProgress}
              subtext={`${k.pending} pending review`}
              icon={Clock}
              accent="amber"
            />
            <KpiCard
              label="Critical Open"
              value={k.criticalOpen}
              subtext="High-priority tickets"
              icon={AlertTriangle}
              accent="rose"
            />
          </div>
        ) : null}

        {/* Quick Action Banner */}
        <div className="cs-card p-6 bg-gradient-to-r from-navy-850 via-navy-850 to-teal-900/30 border-teal-400/25 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-white">Spot an infrastructure hazard nearby?</h2>
            <p className="text-xs sm:text-sm text-slate-300">
              Submit photos & location. Our AI auto-classifies priority, checks duplicates, and routes to the right department.
            </p>
          </div>
          <Link to="/citizen/submit" className="cs-btn-primary shrink-0">
            <FilePlus2 className="w-4 h-4" />
            Submit New Complaint
          </Link>
        </div>

        {/* Recent Complaints */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-white">Recent Complaint Activity</h2>
            <Link
              to="/citizen/complaints"
              className="text-xs font-semibold text-teal-300 hover:text-teal-200 inline-flex items-center gap-1"
            >
              View All History
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {loading ? (
            <TableSkeleton rows={4} />
          ) : complaints.length === 0 ? (
            <EmptyState
              title="No complaints submitted yet"
              description="Help improve your neighborhood by reporting potholes, water leaks, broken streetlights, or waste dumps."
              action={
                <Link to="/citizen/submit" className="cs-btn-primary text-xs">
                  <FilePlus2 className="w-4 h-4" />
                  File Your First Report
                </Link>
              }
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {complaints.map((c) => (
                <button
                  key={c.id}
                  onClick={() => setSelectedId(c.id)}
                  className="cs-card-hover p-5 text-left space-y-3 flex flex-col justify-between"
                >
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-teal-300">
                        {c.ticketCode}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <PriorityBadge priority={c.priority} />
                        <StatusBadge status={c.status} />
                      </div>
                    </div>
                    <h3 className="text-sm font-bold text-white leading-snug line-clamp-2">
                      {c.title}
                    </h3>
                    {c.aiSummary && (
                      <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                        {c.aiSummary}
                      </p>
                    )}
                  </div>

                  <div className="pt-2.5 border-t border-slate-800/70 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                    <div className="flex items-center gap-2">
                      <CategoryChip category={c.category} />
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-slate-500" />
                        {c.city}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      {c.imageCount > 0 && (
                        <span className="inline-flex items-center gap-1 text-teal-300">
                          <ImageIcon className="w-3 h-3" /> {c.imageCount}
                        </span>
                      )}
                      <span>{formatRelativeTime(c.updatedAt)}</span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <ComplaintDetailDrawer
        complaintId={selectedId}
        onClose={() => setSelectedId(null)}
        onUpdated={load}
      />
    </AppShell>
  );
}
