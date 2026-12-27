import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Search, FilePlus2, RotateCcw, Image as ImageIcon, MapPin, CopyCheck } from 'lucide-react';
import AppShell from '../components/layout/AppShell.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import { StatusBadge, PriorityBadge, CategoryChip } from '../components/ui/Badge.jsx';
import { TableSkeleton } from '../components/ui/LoadingSkeleton.jsx';
import ComplaintDetailDrawer from '../components/complaints/ComplaintDetailDrawer.jsx';
import { api } from '../api/client.js';
import { CATEGORIES, STATUSES } from '../utils/constants.js';
import { formatDate } from '../utils/format.js';

export default function CitizenComplaintsPage() {
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [status, setStatus] = useState('All');
  const [selectedId, setSelectedId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.listComplaints({ search, category, status, limit: 100 });
      setItems(res.items || []);
      setTotal(res.total || 0);
    } finally {
      setLoading(false);
    }
  }, [search, category, status]);

  useEffect(() => {
    const t = setTimeout(load, 200);
    return () => clearTimeout(t);
  }, [load]);

  return (
    <AppShell
      title="My Complaint History"
      subtitle={`${total} report${total === 1 ? '' : 's'} submitted under your citizen account`}
      headerAction={
        <Link to="/citizen/submit" className="cs-btn-primary text-xs py-2 px-3.5">
          <FilePlus2 className="w-3.5 h-3.5" />
          New Report
        </Link>
      }
    >
      <div className="space-y-5">
        <div className="cs-card p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
          <div className="lg:col-span-2">
            <label className="cs-label">Search</label>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by ticket ID, title, locality or city..."
                className="cs-input pl-9"
              />
            </div>
          </div>
          <div>
            <label className="cs-label">Category</label>
            <select value={category} onChange={(e) => setCategory(e.target.value)} className="cs-select">
              <option value="All">All Categories</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div className="flex gap-2 items-end">
            <div className="flex-1">
              <label className="cs-label">Status</label>
              <select value={status} onChange={(e) => setStatus(e.target.value)} className="cs-select">
                <option value="All">All Statuses</option>
                {STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <button
              onClick={() => {
                setSearch('');
                setCategory('All');
                setStatus('All');
              }}
              className="cs-btn-secondary py-2.5 px-3"
              title="Reset filters"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {loading ? (
          <TableSkeleton rows={6} />
        ) : items.length === 0 ? (
          <EmptyState
            title="No matching complaints found"
            description="Try clearing your filters or submit a new civic issue report."
            action={
              <Link to="/citizen/submit" className="cs-btn-primary text-xs">
                <FilePlus2 className="w-4 h-4" /> Report Issue
              </Link>
            }
          />
        ) : (
          <div className="cs-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 bg-navy-900/80 text-slate-400 uppercase tracking-wider text-[10px]">
                    <th className="py-3.5 px-4">Ticket</th>
                    <th className="py-3.5 px-4">Issue</th>
                    <th className="py-3.5 px-4">Category</th>
                    <th className="py-3.5 px-4">Priority</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4">Department</th>
                    <th className="py-3.5 px-4 text-right">Submitted</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {items.map((c) => (
                    <tr
                      key={c.id}
                      onClick={() => setSelectedId(c.id)}
                      className="cursor-pointer hover:bg-navy-800/55 transition-colors"
                    >
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className="font-mono font-bold text-teal-300 block">{c.ticketCode}</span>
                        {c.duplicateTicketCode && (
                          <span className="text-[10px] text-amber-300 inline-flex items-center gap-1 mt-0.5">
                            <CopyCheck className="w-3 h-3" /> Linked
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 max-w-xs">
                        <p className="font-semibold text-white truncate">{c.title}</p>
                        <p className="text-[11px] text-slate-400 inline-flex items-center gap-1.5 mt-0.5">
                          <MapPin className="w-3 h-3 text-slate-500" />
                          {c.locality ? `${c.locality}, ` : ''}{c.city}
                          {c.imageCount > 0 && (
                            <span className="inline-flex items-center gap-0.5 text-teal-300 ml-1">
                              <ImageIcon className="w-3 h-3" /> {c.imageCount}
                            </span>
                          )}
                        </p>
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
                      <td className="py-3.5 px-4 text-slate-300 whitespace-nowrap">
                        {c.departmentName || '—'}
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
        onClose={() => setSelectedId(null)}
        onUpdated={load}
      />
    </AppShell>
  );
}
