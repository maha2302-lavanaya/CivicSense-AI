import { useEffect, useState } from 'react';
import {
  X,
  MapPin,
  Clock,
  Building2,
  UserCheck,
  Sparkles,
  MessageSquarePlus,
  Send,
  ThumbsUp,
  Image as ImageIcon,
  Save,
  CopyCheck,
} from 'lucide-react';
import { api } from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { StatusBadge, PriorityBadge, CategoryChip } from '../ui/Badge.jsx';
import AiBadge from '../ui/AiBadge.jsx';
import { PRIORITIES, STATUSES } from '../../utils/constants.js';
import { formatDateTime } from '../../utils/format.js';

export default function ComplaintDetailDrawer({
  complaintId,
  departments = [],
  onClose,
  onUpdated = null,
}) {
  const { isAdmin } = useAuth();
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [comment, setComment] = useState('');
  const [posting, setPosting] = useState(false);
  const [lightbox, setLightbox] = useState(null);

  // Admin edit fields
  const [editStatus, setEditStatus] = useState('');
  const [editPriority, setEditPriority] = useState('');
  const [editDeptId, setEditDeptId] = useState('');
  const [editOfficer, setEditOfficer] = useState('');
  const [editNote, setEditNote] = useState('');
  const [savingAdmin, setSavingAdmin] = useState(false);

  useEffect(() => {
    if (!complaintId) return;
    let active = true;
    setLoading(true);
    setError('');
    api
      .getComplaint(complaintId)
      .then((res) => {
        if (!active) return;
        setData(res);
        const c = res.complaint;
        setEditStatus(c.status);
        setEditPriority(c.priority);
        setEditDeptId(c.departmentId || '');
        setEditOfficer(c.assignedOfficer || '');
        setEditNote('');
      })
      .catch((err) => {
        if (active) setError(err.message || 'Unable to load complaint details.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [complaintId]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        if (lightbox) setLightbox(null);
        else onClose?.();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [lightbox, onClose]);

  if (!complaintId) return null;

  const handleAdminSave = async (e) => {
    e.preventDefault();
    setSavingAdmin(true);
    try {
      const res = await api.updateComplaint(data.complaint.id, {
        status: editStatus,
        priority: editPriority,
        departmentId: editDeptId ? Number(editDeptId) : null,
        assignedOfficer: editOfficer,
        comment: editNote,
        resolutionNote: editStatus === 'Resolved' && editNote ? editNote : undefined,
      });
      setData((prev) => ({
        ...prev,
        complaint: res.complaint,
        updates: res.updates,
      }));
      setEditNote('');
      toast.success(`Updated ${res.complaint.ticketCode} successfully.`);
      onUpdated?.(res.complaint);
    } catch (err) {
      toast.error(err.message || 'Failed to update complaint.');
    } finally {
      setSavingAdmin(false);
    }
  };

  const handlePostComment = async (e) => {
    e.preventDefault();
    if (comment.trim().length < 3) return;
    setPosting(true);
    try {
      const res = await api.addComment(data.complaint.id, comment.trim());
      setData((prev) => ({ ...prev, updates: res.updates }));
      setComment('');
      toast.success('Follow-up update posted.');
    } catch (err) {
      toast.error(err.message || 'Could not post comment.');
    } finally {
      setPosting(false);
    }
  };

  const handleUpvote = async () => {
    try {
      const res = await api.upvoteComplaint(data.complaint.id);
      setData((prev) => ({
        ...prev,
        complaint: { ...prev.complaint, upvotes: res.upvotes },
      }));
      toast.success('Endorsed complaint priority.');
    } catch (err) {
      toast.error(err.message || 'Upvote failed.');
    }
  };

  const c = data?.complaint;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-navy-950/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl h-full bg-navy-900 border-l border-teal-400/20 shadow-2xl flex flex-col animate-slide-in-right"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="px-6 py-4 border-b border-slate-800/80 flex items-start justify-between gap-4 bg-navy-950/60">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-bold text-teal-300 bg-teal-500/10 border border-teal-400/30 rounded-md px-2 py-0.5">
                {c?.ticketCode || 'Loading...'}
              </span>
              {c && <StatusBadge status={c.status} />}
              {c && <PriorityBadge priority={c.priority} score={c.aiPriorityScore} />}
            </div>
            <h2 className="text-base sm:text-lg font-bold text-white mt-2 leading-snug">
              {c?.title || 'Fetching complaint details'}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-navy-800 transition-colors shrink-0"
            aria-label="Close drawer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {loading ? (
            <div className="space-y-4">
              <div className="cs-skeleton h-20 rounded-xl" />
              <div className="cs-skeleton h-32 rounded-xl" />
              <div className="cs-skeleton h-40 rounded-xl" />
            </div>
          ) : error ? (
            <div className="rounded-xl border border-rose-400/30 bg-rose-500/10 p-4 text-sm text-rose-200">
              {error}
            </div>
          ) : c ? (
            <>
              {/* Metadata Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl bg-navy-850/80 border border-slate-800 p-3 space-y-1">
                  <span className="text-slate-400 inline-flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-teal-400" /> Location
                  </span>
                  <p className="text-slate-100 font-medium">
                    {c.locality ? `${c.locality}, ` : ''}{c.city}, {c.state}
                  </p>
                  {c.address && <p className="text-slate-500">{c.address}</p>}
                </div>

                <div className="rounded-xl bg-navy-850/80 border border-slate-800 p-3 space-y-1">
                  <span className="text-slate-400 inline-flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-teal-400" /> Assigned Department
                  </span>
                  <p className="text-slate-100 font-medium">{c.departmentName || 'Pending assignment'}</p>
                  {c.assignedOfficer && (
                    <p className="text-slate-400 inline-flex items-center gap-1">
                      <UserCheck className="w-3 h-3 text-emerald-400" /> Officer: {c.assignedOfficer}
                    </p>
                  )}
                </div>

                <div className="rounded-xl bg-navy-850/80 border border-slate-800 p-3 space-y-1">
                  <span className="text-slate-400 inline-flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-teal-400" /> Reported
                  </span>
                  <p className="text-slate-100 font-medium">{formatDateTime(c.createdAt)}</p>
                  {c.resolvedAt && (
                    <p className="text-emerald-300">Resolved: {formatDateTime(c.resolvedAt)}</p>
                  )}
                </div>

                <div className="rounded-xl bg-navy-850/80 border border-slate-800 p-3 flex items-center justify-between gap-2">
                  <div>
                    <span className="text-slate-400 block">Category</span>
                    <div className="mt-1">
                      <CategoryChip category={c.category} />
                    </div>
                  </div>
                  <button
                    onClick={handleUpvote}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-navy-800 border border-teal-400/25 px-3 py-1.5 text-xs font-semibold text-teal-200 hover:bg-teal-500/15 transition-colors"
                  >
                    <ThumbsUp className="w-3.5 h-3.5" />
                    {c.upvotes}
                  </button>
                </div>
              </div>

              {/* Description */}
              <div className="space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Citizen Report Description
                </h3>
                <p className="text-sm text-slate-200 leading-relaxed bg-navy-850/60 border border-slate-800 rounded-xl p-4">
                  {c.description}
                </p>
                {isAdmin && c.citizen && (
                  <p className="text-xs text-slate-400">
                    Reported by: <span className="text-slate-200 font-medium">{c.citizen.fullName}</span>
                    {' · '}
                    <span className="text-slate-300">{c.citizen.email}</span>
                    {c.citizen.phone ? ` · ${c.citizen.phone}` : ''}
                  </p>
                )}
              </div>

              {/* Linked Duplicate Banner */}
              {c.duplicateTicketCode && (
                <div className="rounded-xl border border-amber-400/35 bg-amber-500/10 p-3.5 flex items-center gap-3 text-xs text-amber-200">
                  <CopyCheck className="w-4 h-4 shrink-0" />
                  <span>
                    Linked as a potential duplicate of{' '}
                    <strong className="font-mono">{c.duplicateTicketCode}</strong>
                    {c.duplicateScore ? ` (${c.duplicateScore}% similarity)` : ''}.
                  </span>
                </div>
              )}

              {/* Uploaded Photos */}
              {c.images?.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 inline-flex items-center gap-1.5">
                    <ImageIcon className="w-3.5 h-3.5 text-teal-400" />
                    Supporting Evidence ({c.images.length})
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {c.images.map((img) => (
                      <button
                        key={img.id}
                        type="button"
                        onClick={() => setLightbox(img)}
                        className="group relative aspect-video rounded-xl overflow-hidden border border-slate-700/70 bg-navy-950"
                      >
                        <img
                          src={img.url}
                          alt={img.originalName}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                        />
                        <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-navy-950/90 to-transparent px-2 py-1 text-[10px] text-slate-200 truncate text-left">
                          {img.originalName}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* AI Triage & Explainable Priority Card */}
              <div className="rounded-2xl border border-teal-400/25 bg-gradient-to-br from-navy-850/95 to-navy-900 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-teal-300" />
                    <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                      AI Analysis & Explainable Priority
                    </h3>
                  </div>
                  <AiBadge provider={c.aiProvider} modeLabel={c.aiModeLabel} compact />
                </div>

                {c.aiSummary && (
                  <p className="text-xs text-teal-100/90 bg-teal-500/[0.08] border border-teal-400/20 rounded-xl p-3 leading-relaxed">
                    <strong className="text-teal-300">Summary:</strong> {c.aiSummary}
                  </p>
                )}

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400">Explainable Priority Score</span>
                    <span className="font-mono font-bold text-white">{c.aiPriorityScore} / 100</span>
                  </div>
                  <div className="h-2 rounded-full bg-navy-950 overflow-hidden border border-slate-800">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        c.aiPriorityScore >= 76
                          ? 'bg-gradient-to-r from-rose-500 to-rose-400'
                          : c.aiPriorityScore >= 56
                          ? 'bg-gradient-to-r from-orange-500 to-amber-400'
                          : 'bg-gradient-to-r from-teal-500 to-teal-300'
                      }`}
                      style={{ width: `${Math.min(100, c.aiPriorityScore || 0)}%` }}
                    />
                  </div>
                </div>

                {c.aiPriorityFactors?.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    {c.aiPriorityFactors.map((f, idx) => (
                      <div
                        key={idx}
                        className="flex items-start justify-between gap-3 text-[11px] bg-navy-950/60 border border-slate-800/70 rounded-lg px-3 py-2"
                      >
                        <div>
                          <p className="text-slate-200 font-medium">{f.label}</p>
                          {f.reason && <p className="text-slate-500 mt-0.5">{f.reason}</p>}
                        </div>
                        <span className="font-mono font-bold text-teal-300 shrink-0">
                          +{f.impact}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Admin Action Console */}
              {isAdmin && (
                <form
                  onSubmit={handleAdminSave}
                  className="rounded-2xl border border-indigo-400/25 bg-indigo-500/[0.05] p-4 space-y-3.5"
                >
                  <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-200">
                    Administrator Workflow & Assignment
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="cs-label">Status</label>
                      <select
                        value={editStatus}
                        onChange={(e) => setEditStatus(e.target.value)}
                        className="cs-select"
                      >
                        {STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="cs-label">Priority</label>
                      <select
                        value={editPriority}
                        onChange={(e) => setEditPriority(e.target.value)}
                        className="cs-select"
                      >
                        {PRIORITIES.map((p) => (
                          <option key={p} value={p}>
                            {p}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="cs-label">Department</label>
                      <select
                        value={editDeptId}
                        onChange={(e) => setEditDeptId(e.target.value)}
                        className="cs-select"
                      >
                        <option value="">Unassigned</option>
                        {departments.map((d) => (
                          <option key={d.id} value={d.id}>
                            {d.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="cs-label">Field Officer</label>
                      <input
                        type="text"
                        value={editOfficer}
                        onChange={(e) => setEditOfficer(e.target.value)}
                        placeholder="e.g. R. Kulkarni"
                        className="cs-input"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="cs-label">Update / Resolution Note</label>
                    <textarea
                      rows={2}
                      value={editNote}
                      onChange={(e) => setEditNote(e.target.value)}
                      placeholder="Add dispatch update or resolution verification details (visible to citizen)..."
                      className="cs-input resize-none"
                    />
                  </div>
                  <div className="flex justify-end">
                    <button type="submit" disabled={savingAdmin} className="cs-btn-primary text-xs py-2">
                      <Save className="w-3.5 h-3.5" />
                      {savingAdmin ? 'Saving...' : 'Save & Notify Citizen'}
                    </button>
                  </div>
                </form>
              )}

              {/* Similar / Duplicate Candidates */}
              {data.potentialDuplicates?.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Similar Reports Nearby ({data.potentialDuplicates.length})
                  </h3>
                  <div className="space-y-2">
                    {data.potentialDuplicates.slice(0, 3).map((m) => (
                      <div
                        key={m.id}
                        className="rounded-xl bg-navy-850/70 border border-slate-800 p-3 flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-teal-300 font-semibold">{m.ticketCode}</span>
                            <StatusBadge status={m.status} />
                          </div>
                          <p className="text-slate-200 truncate mt-1">{m.title}</p>
                        </div>
                        <span className="font-mono text-[11px] font-bold text-amber-300 shrink-0">
                          {m.similarity}% match
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Status Timeline */}
              <div className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Activity & Resolution Timeline
                </h3>
                <ol className="relative border-l border-teal-400/20 ml-2 space-y-4 pl-5">
                  {data.updates?.map((u) => (
                    <li key={u.id} className="relative">
                      <span
                        className={`absolute -left-[25px] top-1 w-2.5 h-2.5 rounded-full border-2 border-navy-900 ${
                          u.statusTo === 'Resolved'
                            ? 'bg-emerald-400'
                            : u.actorRole === 'admin'
                            ? 'bg-teal-400'
                            : 'bg-slate-400'
                        }`}
                      />
                      <div className="rounded-xl bg-navy-850/70 border border-slate-800/80 p-3 text-xs space-y-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-semibold text-slate-100">
                            {u.actorName}{' '}
                            <span className="text-[10px] uppercase tracking-wider text-teal-300/90 ml-1">
                              {u.actorRole}
                            </span>
                          </span>
                          <span className="text-[10px] text-slate-500">
                            {formatDateTime(u.createdAt)}
                          </span>
                        </div>
                        {u.statusTo && u.statusFrom !== u.statusTo && (
                          <div className="pt-0.5">
                            <StatusBadge status={u.statusTo} />
                          </div>
                        )}
                        <p className="text-slate-300 leading-relaxed pt-0.5">{u.message}</p>
                      </div>
                    </li>
                  ))}
                </ol>

                {/* Follow-up Comment Form */}
                <form onSubmit={handlePostComment} className="flex items-start gap-2 pt-2">
                  <div className="relative flex-1">
                    <MessageSquarePlus className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
                    <input
                      type="text"
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      placeholder="Post a follow-up note or status question..."
                      className="cs-input pl-9"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={posting || comment.trim().length < 3}
                    className="cs-btn-secondary py-2.5 px-4 shrink-0"
                  >
                    <Send className="w-3.5 h-3.5" />
                    Post
                  </button>
                </form>
              </div>
            </>
          ) : null}
        </div>
      </div>

      {/* Image Lightbox */}
      {lightbox && (
        <div
          className="fixed inset-0 z-[60] bg-black/85 flex items-center justify-center p-6"
          onClick={(e) => {
            e.stopPropagation();
            setLightbox(null);
          }}
        >
          <button
            onClick={() => setLightbox(null)}
            className="absolute top-5 right-5 p-2 rounded-full bg-navy-900 border border-slate-700 text-white"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={lightbox.url}
            alt={lightbox.originalName}
            className="max-w-full max-h-[85vh] rounded-2xl border border-teal-400/20 shadow-2xl"
          />
        </div>
      )}
    </div>
  );
}
