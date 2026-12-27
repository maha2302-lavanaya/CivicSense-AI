import { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Search,
  Download,
  RotateCcw,
  MapPin,
  Image as ImageIcon,
  CopyCheck,
} from 'lucide-react';
import AppShell from '../components/layout/AppShell.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import { StatusBadge, PriorityBadge, CategoryChip } from '../components/ui/Badge.jsx';
import AiBadge from '../components/ui/AiBadge.jsx';
import { TableSkeleton } from '../components/ui/LoadingSkeleton.jsx';
import ComplaintDetailDrawer from '../components/complaints/ComplaintDetailDrawer.jsx';
import { api } from '../api/client.js';
import { CATEGORIES, PRIORITIES, STATUSES } from '../utils/constants.js';
import { formatDate, exportComplaintsToCsv } from '../utils/format.js';

export default function AdminComplaintsPage() {
  const [params] = useSearchParams();
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [departments, setDepartments] = useState([]);
  const [states, setStates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState(null);

  const [search, setSearch] = useState('');
  const [stateFilter, setStateFilter] = useState('All');
  const [category, setCategory] = useState('All');
  const [status, setStatus] = useState('All');
  const [priority, setPriority] = useState(params.get('priority') || 'All');
  const [departmentId, setDepartmentId] = useState('All');
  const [sort, setSort] = useState('newest');

  useEffect(() => {
    Promise.all([api.getDepartments(), api.getAdminAnalytics()])
      .then(([deptRes, anRes]) => {
        setDepartments(deptRes.departments || []);
        setStates(anRes.filtersAvailable?.states || []);
      })
      .catch(() => {});
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.listComplaints({
        search,
        state: stateFilter,
        category,
        status,
        priority,
        departmentId,
        sort,
        limit: 100,
      });
      setItems(res.items || []);
      setTotal(res.total || 0);
    } finally {
      setLoading(false);
    }
  }, [search, stateFilter, category, status, priority, departmentId, sort]);

  useEffect(() => {
    const t = setTimeout(load, 200);
    return () => clearTimeout(t);
  }, [load]);

  const resetFilters = () => {
    setSearch('');
    setStateFilter('All');
    setCategory('All');
    setStatus('All');
    setPriority('All');
    setDepartmentId('All');
    setSort('newest');
  };

  return (
    <AppShell
      title="Complaint Management Console"
      subtitle={`Viewing ${items.length} of ${total} civic reports across India`}
      headerAction={
        <button
          onClick={() => exportComplaintsToCsv(items)}
          disabled={items.length === 0}
          className="cs-btn-secondary text-xs py-2 px-3.5"
        >
          <Download className="w-3.5 h-3.5" />
          Export CSV
        </button>
      }
    >
      <div className="space-y-5">
        {/* Multi-filter Toolbar */}
        <div className="cs-card p-4 space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-5 relative">
              <Search className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search ticket ID, title, locality, city or keyword..."
                className="cs-input pl-9"
              />
            </div>
            <div className="md:col-span-2">
              <select value={stateFilter} onChange={(e) => setStateFilter(e.target.value)} className="cs-select">
                <option value="All">All States</option>
                {states.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div className="md:col-span-2">
              <select value={category} onChange={(e) => setCategory(e.target.value)} className="cs-select">
                <option value="All">All Categories</option>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div className="md:col-span-3 flex gap-2">
              <select value={sort} onChange={(e) => setSort(e.target.value)} className="cs-select">
                <option value="newest">Sort: Newest First</option>
                <option value="priority">Sort: Highest AI Priority</option>
                <option value="updated">Sort: Recently Updated</option>
                <option value="oldest">Sort: Oldest First</option>
              </select>
              <button onClick={resetFilters} className="cs-btn-secondary px-3" title="Reset filters">
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <select value={status} onChange={(e) => setStatus(e.target.value)} className="cs-select">
              <option value="All">All Statuses</option>
              {STATUSES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            <select value={priority} onChange={(e) => setPriority(e.target.value)} className="cs-select">
              <option value="All">All Priorities</option>
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
            <select value={departmentId} onChange={(e) => setDepartmentId(e.target.value)} className="cs-select">
              <option value="All">All Departments</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Complaints Table */}
        {loading ? (
          <TableSkeleton rows={8} />
        ) : items.length === 0 ? (
          <EmptyState
            title="No complaints match your filters"
            description="Adjust your location, status, category, or priority filters to see more reports."
            action={
              <button onClick={resetFilters} className="cs-btn-secondary text-xs">
                Reset All Filters
              </button>
            }
          />
        ) : (
          <div className="cs-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 bg-navy-900/85 text-slate-400 uppercase tracking-wider text-[10px]">
                    <th className="py-3.5 px-4">Ticket</th>
                    <th className="py-3.5 px-4">Complaint & Citizen</th>
                    <th className="py-3.5 px-4">Location</th>
                    <th className="py-3.5 px-4">Category</th>
                    <th className="py-3.5 px-4">Priority</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4">Department</th>
                    <th className="py-3.5 px-4">AI Engine</th>
                    <th className="py-3.5 px-4 text-right">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {items.map((c) => (
                    <tr
                      key={c.id}
                      onClick={() => setSelectedId(c.id)}
                      className="cursor-pointer hover:bg-navy-800/60 transition-colors"
                    >
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className="font-mono font-bold text-teal-300">{c.ticketCode}</span>
                        {c.duplicateTicketCode && (
                          <span className="flex items-center gap-1 text-[10px] text-amber-300 mt-0.5">
                            <CopyCheck className="w-3 h-3" /> Dup
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 max-w-[260px]">
                        <p className="font-semibold text-white truncate">{c.title}</p>
                        <p className="text-[11px] text-slate-400 flex items-center gap-2 mt-0.5">
                          <span className="truncate">{c.citizen?.fullName || 'Citizen'}</span>
                          {c.imageCount > 0 && (
                            <span className="inline-flex items-center gap-0.5 text-teal-300 shrink-0">
                              <ImageIcon className="w-3 h-3" /> {c.imageCount}
                            </span>
                          )}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-slate-300">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-slate-500" />
                          {c.city}
                        </span>
                        <span className="block text-[10px] text-slate-500 pl-4">{c.state}</span>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <CategoryChip category={c.category} />
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <PriorityBadge priority={c.priority} score={c.aiPriorityScore} />
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <StatusBadge status={c.status} />
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-slate-300">
                        <p>{c.departmentName || 'Unassigned'}</p>
                        {c.assignedOfficer && (
                          <p className="text-[10px] text-slate-500">{c.assignedOfficer}</p>
                        )}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <AiBadge provider={c.aiProvider} compact />
                      </td>
                      <td className="py-3.5 px-4 text-right text-slate-400 whitespace-nowrap">
                        {formatDate(c.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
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
